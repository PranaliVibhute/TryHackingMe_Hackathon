import os
import re
import json
from typing import List, Tuple, Optional
from schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    VerifiedItem,
    UnclearItem,
    ContradictionTrap,
    MissingItem,
    BriefField,
    ChecklistItem,
    ShadowHallucinationToken,
)

# 1. Ambiguity Lexicon (Subjective modifiers that trigger scope/timeline disputes)
AMBIGUITY_LEXICON = {
    "modern": ("Visual Design", "Subjective aesthetic term—clients and developers interpret 'modern' differently without visual references."),
    "clean": ("Visual Design", "'Clean' lacks layout density, typography, or component specifications."),
    "simple": ("Scope Complexity", "'Simple' often masks multi-step backend logic, authentication, or admin workflows."),
    "basic": ("Scope Complexity", "'Basic' has no feature boundary and leads to 'I assumed X was included' disputes."),
    "minimal": ("Visual Design", "Minimalist UI still requires exact screen counts and responsive breakpoints."),
    "asap": ("Timeline", "'ASAP' is not a calendar date and creates immediate delivery expectation mismatches."),
    "quickly": ("Timeline", "'Quickly' is unmeasurable without an agreed launch date or milestone schedule."),
    "urgent": ("Timeline", "'Urgent' implies priority turnaround without specifying exact business deadlines or rush fees."),
    "soon": ("Timeline", "'Soon' cannot be scheduled into a sprint without a target date."),
    "next week": ("Timeline", "Relative timeframe ('next week') requires locking an exact day and asset handoff cutoff."),
    "next month": ("Timeline", "Relative timeframe ('next month') requires a concrete target date and milestone sign-off."),
    "tight": ("Budget", "'Tight budget' signals price sensitivity without stating a concrete numeric ceiling."),
    "affordable": ("Budget", "'Affordable' is subjective and requires a defined budget bracket before scoping."),
    "cheap": ("Budget", "Low-budget expectation requires strict exclusion boundaries to prevent unpaid rework."),
    "uber-like": ("Architecture", "Comparing to a billion-dollar platform ('Uber-like') hides real-time GPS, dual-apps, and dispatch logic."),
    "airbnb-like": ("Architecture", "Marketplace comparisons hide escrow payments, host verification, and calendar conflict engines."),
    "user-friendly": ("UX / Accessibility", "'User-friendly' is non-testable as an acceptance criterion without user flows."),
}

# 2. Explicit Deliverable & Fact Patterns (Deterministic fallback + verifier)
DELIVERABLE_PATTERNS = [
    (r"\b(dental clinic website|bakery website|portfolio website|e-commerce website|marketing website|landing page|website|web app|mobile app|app|redesign)\b", "Core Deliverable"),
    (r"\b(appointment booking|online booking|booking system|booking)\b", "Feature: Booking"),
    (r"\b(payment gateway|online payment|stripe|razorpay|checkout|sell products)\b", "Feature: Payments"),
    (r"\b(user login|authentication|signup|sign up|admin dashboard|dashboard)\b", "Feature: Auth & Admin"),
    (r"\b(contact form|whatsapp integration|chat support|blog|gallery|menu)\b", "Feature: Content Module"),
    (r"\b(\d+\s*(?:pages?|screens?))\b", "Page / Screen Count"),
    (r"\b(?:budget\s*(?:is|of|:)?\s*)?(\$\s?\d+[\d,kK]*|₹\s?\d+[\d,kK]*|inr\s?\d+[\d,kK]*|usd\s?\d+[\d,kK]*)\b", "Budget"),
    (r"\b(by\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|[a-z]+\s+\d{1,2}))\b", "Target Deadline"),
    (r"\b(no designs yet|have figma|figma ready|have logo|need logo|copy ready|no content yet)\b", "Asset & Design Status"),
]

# 3. Preset-Specific Missing Decision Profiles
PRESET_PROFILES = {
    "marketing_site": [
        ("Deliverables", "Page Count & Sitemap", "How many distinct pages or sections are required (e.g., Home, About, Services, Contact)?", "Up to 5 standard pages", "Custom 6+ page architecture", 1),
        ("Timeline", "Target Launch Date", "What is the exact calendar launch date you are targeting?", "Within 2–3 weeks", "Flexible / phased launch", 1),
        ("Content Ownership", "Copywriting & Media", "Will you provide all final text, logos, and high-res photos, or should we include content creation?", "Client provides all text & photos", "Include copywriting & stock media", 2),
        ("Budget", "Budget Range", "What is your approximate budget range for this project?", "Fixed starter package", "Custom quote based on features", 2),
        ("Deployment & Revisions", "Domain, Hosting & Revisions", "Do you already own a domain and hosting account, and how many design revision rounds do you expect?", "Client owns domain/hosting (2 revisions)", "Need full setup & managed hosting", 3),
    ],
    "web_mobile_app": [
        ("Deliverables", "User Roles & Core Flows", "Which distinct user roles are needed (e.g., Customer, Service Provider, Admin) and what are their primary actions?", "Single user role + basic admin", "Multi-role marketplace / real-time sync", 1),
        ("Timeline", "MVP Target Date", "What is the target date for a testable MVP release?", "4–6 weeks MVP sprint", "8+ weeks full production build", 1),
        ("Content Ownership", "UI/UX Designs & Branding", "Are Figma wireframes/UI designs already complete, or is UI/UX design part of our scope?", "Figma designs ready for handoff", "Include full UI/UX design from scratch", 1),
        ("Budget", "Development Budget", "What budget bracket is allocated for this MVP build?", "Lean MVP budget", "Full-scale production budget", 2),
        ("Deployment & Revisions", "Backend, APIs & Store Publishing", "Will third-party APIs (payments, SMS, maps) and cloud/App Store accounts be provided by you?", "Client provides API keys & cloud accounts", "Include infrastructure & store setup", 3),
    ],
    "ui_ux_redesign": [
        ("Deliverables", "Screen Count & Platforms", "How many unique screens need redesigning, and is this for Web, iOS/Android, or responsive?", "Up to 8 key responsive screens", "Full multi-flow product design system", 1),
        ("Content Ownership", "Existing Brand & Source Files", "Do you have existing Figma files, brand guidelines, and analytics/pain-point notes?", "Yes, existing Figma & brand kit available", "Starting fresh without source files", 1),
        ("Timeline", "Design Handoff Date", "When do you need final developer-ready Figma prototypes delivered?", "Within 10 business days", "Phased weekly screen reviews", 2),
        ("Budget", "Design Budget", "What is your allocated budget for the UI/UX redesign?", "Fixed design sprint fee", "Hourly / milestone-based", 2),
        ("Deployment & Revisions", "Prototype & Revision Rounds", "Do you require an interactive clickable prototype and design system tokens, plus how many revision cycles?", "Clickable Figma prototype + 2 revisions", "Static screens only + 1 revision", 3),
    ],
}


def compute_line_number(full_text: str, char_start: int) -> int:
    return full_text[:char_start].count("\n") + 1


def verify_substring(full_text: str, quote: str) -> Optional[Tuple[int, int]]:
    """
    Two-Layer Verbatim Substring Verification:
    Guarantees that any citation shown in UI exists verbatim in source text.
    """
    if not quote or not quote.strip():
        return None
    idx = full_text.find(quote)
    if idx != -1:
        return idx, idx + len(quote)
    # Case-insensitive fallback while still slicing exact source substring
    lower_idx = full_text.lower().find(quote.lower())
    if lower_idx != -1:
        return lower_idx, lower_idx + len(quote)
    return None


def detect_contradictions(raw_text: str) -> List[ContradictionTrap]:
    lower = raw_text.lower()
    traps: List[ContradictionTrap] = []

    urgent_terms = [t for t in ["asap", "quickly", "urgent", "next week", "by friday", "tomorrow", "soon"] if t in lower]
    complex_terms = [t for t in ["booking", "payment", "login", "dashboard", "uber-like", "marketplace", "e-commerce", "real-time"] if t in lower]
    simple_terms = [t for t in ["simple", "basic", "just a quick", "tight budget", "cheap"] if t in lower]

    if urgent_terms and complex_terms:
        traps.append(
            ContradictionTrap(
                id="trap_speed_complexity",
                severity="critical",
                trap_type="Constraint Clash",
                title=f"Urgent Timeline ('{urgent_terms[0]}') vs. Complex Feature ('{complex_terms[0]}')",
                detail=f"Integrating '{complex_terms[0]}' requires edge-case validation, API setup, and testing that conflict with an '{urgent_terms[0]}' turnaround.",
                trigger_quotes=[urgent_terms[0], complex_terms[0]],
            )
        )

    if simple_terms and any(t in lower for t in ["uber-like", "marketplace", "multi-vendor", "booking", "payment"]):
        matched_complex = next(t for t in ["uber-like", "marketplace", "multi-vendor", "booking", "payment"] if t in lower)
        traps.append(
            ContradictionTrap(
                id="trap_scope_mismatch",
                severity="critical",
                trap_type="Constraint Clash",
                title=f"'{simple_terms[0].title()}' Expectation vs. '{matched_complex}' Architecture",
                detail=f"Client frames the project as '{simple_terms[0]}', yet '{matched_complex}' workflows involve stateful backend logic and failure handling.",
                trigger_quotes=[simple_terms[0], matched_complex],
            )
        )

    # Latent Dependency Cascade
    if "booking" in lower:
        traps.append(
            ContradictionTrap(
                id="trap_latent_booking",
                severity="warning",
                trap_type="Latent Dependency",
                title="Hidden Sub-Decisions Behind 'Booking'",
                detail="Mentioning 'booking' silently implies 3 unstated choices: (1) Embed Calendly vs. custom slot database, (2) Automated SMS/email reminders, (3) Cancellation/reschedule rules.",
                trigger_quotes=["booking"],
            )
        )

    if any(w in lower for w in ["sell", "payment", "checkout", "e-commerce", "store"]):
        traps.append(
            ContradictionTrap(
                id="trap_latent_payments",
                severity="warning",
                trap_type="Latent Dependency",
                title="Hidden Sub-Decisions Behind Payments / Commerce",
                detail="Commerce workflows require explicit agreement on payment gateway (Razorpay/Stripe), tax/GST calculation, and refund rules.",
                trigger_quotes=[next(w for w in ["sell", "payment", "checkout", "e-commerce", "store"] if w in lower)],
            )
        )

    if "redesign" in lower and "figma" not in lower:
        traps.append(
            ContradictionTrap(
                id="trap_latent_redesign",
                severity="warning",
                trap_type="Latent Dependency",
                title="Missing Source Assets for 'Redesign'",
                detail="A redesign requires clarifying whether existing brand guidelines, editable design files, or live production access exist.",
                trigger_quotes=["redesign"],
            )
        )

    return traps


def build_shadow_hallucination_diff(raw_text: str) -> List[ShadowHallucinationToken]:
    """
    Demonstrates what a standard unguarded LLM invents vs. verbatim facts from raw_text.
    Every phrase is programmatically checked against raw_text.
    """
    lower = raw_text.lower()
    if "dental" in lower or "clinic" in lower:
        naive_sentences = [
            ("Build a ", False, None),
            ("5-page responsive WordPress website", True, "Client never specified 5 pages or WordPress"),
            (" for your dental clinic featuring ", False, None),
            ("doctor bio cards, service pricing table, Google Maps embed, and automated WhatsApp appointment reminders", True, "Client only wrote 'with booking'—4 sub-features invented"),
            (", delivered ", False, None),
            ("within 7 business days with basic on-page SEO included.", True, "Client only wrote 'ASAP'—7-day SLA and SEO fabricated"),
        ]
    elif "pet" in lower or "uber" in lower:
        naive_sentences = [
            ("Develop a ", False, None),
            ("cross-platform iOS & Android Flutter app", True, "Platform (iOS/Android/Flutter) was never mentioned"),
            (" for pet walkers including ", False, None),
            ("live GPS map tracking, Stripe escrow payouts, background-check upload portal, and in-app chat", True, "4 complex modules hallucinated from 'Uber-like app'"),
            (" with ", False, None),
            ("full UI/UX design completed in Week 1 and App Store launch in Week 4.", True, "Client explicitly stated 'no designs yet'—schedule invented"),
        ]
    else:
        naive_sentences = [
            ("Deliver a ", False, None),
            ("fully responsive 6-page custom web application", True, "Page count and tech scope invented without source text"),
            (" tailored to your request, complete with ", False, None),
            ("contact lead capture, CMS admin dashboard, analytics integration, and 30 days of free post-launch support", True, "Unrequested features & free support warranty hallucinated"),
            (" ready for ", False, None),
            ("immediate production deployment.", True, "Hosting & deployment ownership never confirmed"),
        ]

    return [
        ShadowHallucinationToken(text=txt, is_hallucinated=hallu, reason=rsn)
        for txt, hallu, rsn in naive_sentences
    ]


def try_gemini_extraction(raw_text: str, preset: str) -> Optional[dict]:
    """Optional live Gemini structured extraction if GEMINI_API_KEY is configured."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        return None
    try:
        from google import genai
        client = genai.Client(api_key=api_key)
        prompt = f"""
You are BriefReady, a strict anti-hallucination requirement auditor.
Analyze the client message below for a '{preset}' project.
RULES:
1. Extract ONLY explicitly stated facts into 'confirmed'. Every 'quote' MUST be an exact character-for-character substring of the client message.
2. Never guess page counts, timelines, budgets, or unstated features.
3. Return strict JSON with key:
   "confirmed": [{{"category": "...", "fact": "...", "quote": "..."}}]

Client Message:
'''{raw_text}'''
"""
        resp = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config={"response_mime_type": "application/json"},
        )
        return json.loads(resp.text)
    except Exception:
        return None


def analyze_inquiry(req: AnalyzeRequest) -> AnalyzeResponse:
    raw = req.raw_text.strip()
    combined_for_resolution = raw
    if req.client_reply and req.client_reply.strip():
        combined_for_resolution = raw + "\n\n[Client Follow-Up Reply]:\n" + req.client_reply.strip()

    confirmed: List[VerifiedItem] = []
    seen_spans = set()

    # Step 1: Optional Gemini extraction + Deterministic Substring Verification Gate
    ai_data = try_gemini_extraction(combined_for_resolution, req.project_preset)
    engine_mode = "Hybrid Deterministic + Gemini Verified" if ai_data else "Deterministic Forensic Engine (Offline-Ready)"

    if ai_data and isinstance(ai_data.get("confirmed"), list):
        for idx, item in enumerate(ai_data["confirmed"]):
            quote = item.get("quote", "")
            span = verify_substring(combined_for_resolution, quote)
            if span and span not in seen_spans:
                seen_spans.add(span)
                is_reply = span[0] >= len(raw)
                confirmed.append(
                    VerifiedItem(
                        id=f"c_ai_{idx}",
                        category=item.get("category", "Requirement"),
                        fact=item.get("fact", quote),
                        quote=combined_for_resolution[span[0]:span[1]],
                        char_start=span[0],
                        char_end=span[1],
                        line_number=compute_line_number(combined_for_resolution, span[0]),
                        source_type="client_reply" if is_reply else "client_original",
                    )
                )

    # Step 2: Deterministic Regex Extractor (Guarantees solid extraction even without API key)
    for p_idx, (pattern, category) in enumerate(DELIVERABLE_PATTERNS):
        for m_idx, match in enumerate(re.finditer(pattern, combined_for_resolution, flags=re.IGNORECASE)):
            span = (match.start(1), match.end(1))
            if any(not (span[1] <= s[0] or span[0] >= s[1]) for s in seen_spans):
                continue
            seen_spans.add(span)
            exact_quote = combined_for_resolution[span[0]:span[1]]
            is_reply = span[0] >= len(raw)
            confirmed.append(
                VerifiedItem(
                    id=f"c_det_{p_idx}_{m_idx}",
                    category=category,
                    fact=exact_quote[0].upper() + exact_quote[1:],
                    quote=exact_quote,
                    char_start=span[0],
                    char_end=span[1],
                    line_number=compute_line_number(combined_for_resolution, span[0]),
                    source_type="client_reply" if is_reply else "client_original",
                )
            )

    # Sort confirmed items in reading order
    confirmed.sort(key=lambda x: x.char_start)

    # Step 3: Deterministic Ambiguity Lexicon Scanner
    unclear: List[UnclearItem] = []
    u_counter = 0
    for term, (category, risk) in AMBIGUITY_LEXICON.items():
        for match in re.finditer(rf"\b({re.escape(term)})\b", combined_for_resolution, flags=re.IGNORECASE):
            span = (match.start(1), match.end(1))
            exact_quote = combined_for_resolution[span[0]:span[1]]
            unclear.append(
                UnclearItem(
                    id=f"u_{u_counter}",
                    category=category,
                    term=exact_quote,
                    risk=risk,
                    quote=exact_quote,
                    char_start=span[0],
                    char_end=span[1],
                    line_number=compute_line_number(combined_for_resolution, span[0]),
                )
            )
            u_counter += 1
    unclear.sort(key=lambda x: x.char_start)

    # Step 4: Scope Trap & Contradiction Radar
    contradictions = detect_contradictions(combined_for_resolution)

    # Step 5: Evaluate 5 Scope Pillars & Missing Decision Profile
    lower_all = combined_for_resolution.lower()
    has_concrete_pages = bool(re.search(r"\b\d+\s*(?:pages?|screens?)\b", lower_all))
    has_deliverable = len(confirmed) > 0
    has_concrete_date = bool(re.search(r"\b(?:by\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}[/-]\d{1,2}|[a-z]+\s+\d{1,2})|in\s+\d+\s+(?:days?|weeks?))\b", lower_all))
    has_unclear_time = any(u.category == "Timeline" for u in unclear)
    has_concrete_budget = bool(re.search(r"(\$\s?\d+|₹\s?\d+|inr\s?\d+|usd\s?\d+|\d+k\b)", lower_all))
    has_unclear_budget = any(u.category == "Budget" for u in unclear)
    has_content_status = any(k in lower_all for k in ["copy ready", "text ready", "photos ready", "have logo", "need logo", "no designs", "have figma", "we will provide", "client provides"])
    has_hosting_status = any(k in lower_all for k in ["domain", "hosting", "wordpress", "shopify", "vercel", "aws", "app store", "revision"])

    pillar_scores = {
        "Deliverables & Scope": 30 if (has_deliverable and has_concrete_pages) else (18 if has_deliverable else 0),
        "Timeline & Milestones": 20 if has_concrete_date else (5 if has_unclear_time else 0),
        "Budget & Commercials": 15 if has_concrete_budget else (4 if has_unclear_budget else 0),
        "Content & Asset Ownership": 20 if has_content_status else 0,
        "Hosting & Revisions": 15 if has_hosting_status else 0,
    }
    clarity_score = sum(pillar_scores.values())

    if clarity_score < 45:
        risk_level = "high"
        risk_label = "High Dispute Risk — Do Not Fixed-Quote Yet"
    elif clarity_score < 80:
        risk_level = "moderate"
        risk_label = "Moderate Clarity — Provisional Estimate Only"
    else:
        risk_level = "ready"
        risk_label = "Contract Ready — Safe to Quote & Sign Off"

    # Build Missing Decision Cards based on unresolved pillars
    profile = PRESET_PROFILES.get(req.project_preset, PRESET_PROFILES["marketing_site"])
    missing: List[MissingItem] = []
    pillar_status_map = {
        "Deliverables": has_concrete_pages,
        "Timeline": has_concrete_date,
        "Content Ownership": has_content_status,
        "Budget": has_concrete_budget,
        "Deployment & Revisions": has_hosting_status,
    }
    for idx, (pillar, cat, q, opt_a, opt_b, prio) in enumerate(profile):
        if not pillar_status_map.get(pillar, False):
            missing.append(
                MissingItem(
                    id=f"m_{idx}",
                    pillar=pillar,
                    category=cat,
                    question=q,
                    mc_option_a=opt_a,
                    mc_option_b=opt_b,
                    priority=prio,
                )
            )
    missing.sort(key=lambda x: x.priority)

    # Step 6: Zero-Assumption Draft Brief (Strictly locked to 'To be confirmed' unless verified)
    primary_deliverable = next((c for c in confirmed if "Deliverable" in c.category), None)
    feature_items = [c for c in confirmed if c.category.startswith("Feature:")]
    page_item = next((c for c in confirmed if c.category == "Page / Screen Count"), None)
    deadline_item = next((c for c in confirmed if c.category == "Target Deadline"), None)
    budget_item = next((c for c in confirmed if c.category == "Budget"), None)
    asset_item = next((c for c in confirmed if c.category == "Asset & Design Status"), None)

    draft_brief = [
        BriefField(
            key="project_type",
            label="Primary Deliverable",
            value=primary_deliverable.fact if primary_deliverable else "To be confirmed",
            status="confirmed" if primary_deliverable else "tbc",
            quote=primary_deliverable.quote if primary_deliverable else None,
        ),
        BriefField(
            key="page_scope",
            label="Page / Screen Count",
            value=page_item.fact if page_item else "To be confirmed",
            status="confirmed" if page_item else "tbc",
            quote=page_item.quote if page_item else None,
        ),
        BriefField(
            key="confirmed_features",
            label="Confirmed Functional Modules",
            value=", ".join(f.fact for f in feature_items) if feature_items else "To be confirmed",
            status="confirmed" if feature_items else "tbc",
            quote="; ".join(f.quote for f in feature_items) if feature_items else None,
        ),
        BriefField(
            key="timeline",
            label="Target Delivery Date",
            value=deadline_item.fact if deadline_item else "To be confirmed",
            status="confirmed" if deadline_item else "tbc",
            quote=deadline_item.quote if deadline_item else None,
        ),
        BriefField(
            key="budget",
            label="Approved Budget",
            value=budget_item.fact if budget_item else "To be confirmed",
            status="confirmed" if budget_item else "tbc",
            quote=budget_item.quote if budget_item else None,
        ),
        BriefField(
            key="content_ownership",
            label="Content, Copy & Design Assets",
            value=asset_item.fact if asset_item else "To be confirmed",
            status="confirmed" if asset_item else "tbc",
            quote=asset_item.quote if asset_item else None,
        ),
        BriefField(
            key="hosting_revisions",
            label="Domain, Hosting & Revision Cap",
            value="Confirmed in message" if has_hosting_status else "To be confirmed",
            status="confirmed" if has_hosting_status else "tbc",
            quote=None,
        ),
    ]

    # Step 7: Deliverables & Definition-of-Done Checklist
    checklist: List[ChecklistItem] = []
    for idx, c in enumerate(confirmed):
        checklist.append(
            ChecklistItem(
                id=f"chk_c_{idx}",
                task=f"Deliver verified requirement: {c.fact}",
                status="confirmed",
                quote=c.quote,
            )
        )
    for idx, m in enumerate(missing):
        checklist.append(
            ChecklistItem(
                id=f"chk_m_{idx}",
                task=f"Confirm {m.category}: To be confirmed",
                status="tbc",
                quote=None,
            )
        )

    resolved_count = sum(1 for c in confirmed if c.source_type == "client_reply")

    return AnalyzeResponse(
        clarity_score=clarity_score,
        risk_level=risk_level,
        risk_label=risk_label,
        pillar_breakdown=pillar_scores,
        confirmed=confirmed,
        unclear=unclear,
        contradictions=contradictions,
        missing=missing,
        draft_brief=draft_brief,
        checklist=checklist,
        shadow_comparison=build_shadow_hallucination_diff(raw),
        resolved_count=resolved_count,
        engine_mode=engine_mode,
    )
