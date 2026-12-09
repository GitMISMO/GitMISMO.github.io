/* FRAME prototype data. The crosswalk rows come from MISMO FRAME Industry Framework Crosswalk v1.8 CLEAN.xlsx
   (sheet Crosswalk, 108 rows) as sent Dec 9, 2026; the journey, NIST alignment, downloads and videos come from the
   interactive mockup by Erin Bittenbender and Kellie Stoll (Dec 8, 2026). */
window.FRAME_DATA = {
"crosswalk": [
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "IS-1 / IS-2",
"exp": "AI use identified across products, operations, compliance, and support; systems and use cases identified",
"where": "Inventory; FbF 2 (discovery)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"inv",
"fbf"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "IS-3",
"exp": "AI in customer-facing or decision-influencing activities",
"where": "Inventory (Consumer Facing?, Does AI Influence Decisions?); SRA 2",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"inv",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "IS-4 / IS-5",
"exp": "Reliance on third parties; AI embedded in vendor products and what vendors disclosed",
"where": "FbF 2.1, 2.2; GP 8; Vendor AI Profile; SRA 1",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"vp",
"sra",
"fbf"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "IS-6",
"exp": "Use of generative AI, LLMs, or similar tools",
"where": "GP 7; FbF 2.1 (general-purpose assistants)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"fbf"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "IS-7",
"exp": "Use cases differentiated by risk or review level",
"where": "Overview 2.5; GP 3; SRA 4",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra",
"ov"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "IS-8",
"exp": "Customer, confidential, or sensitive data entered or processed through AI",
"where": "GP 2 (Data Is Protected), 7.2, 9.2; SRA 2 guidance",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "Doc Request List",
"exp": "Policies, committee materials, board reporting, inventory, risk ratings, vendor lists, change records, GenAI tool lists, validation and monitoring evidence, consumer outputs, audit reports",
"where": "GP; Inventory; SRA; GP 10.4; TF; Log",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"inv",
"sra",
"tf",
"log"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GO-1",
"exp": "AI use and who oversees it",
"where": "GP 4 (roles, RACI); Inventory (owners)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"inv"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GO-2",
"exp": "AI policies, standards, committees, including GenAI and emerging capabilities",
"where": "GP (all); GP 7, 7.5",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GO-3",
"exp": "Risk evaluation, review, and approval of use cases",
"where": "GP 3, 5.2; SRA 4, 5",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GO-4",
"exp": "Information to management and board on AI use and risks",
"where": "GP 4 (Board, Senior Management reporting), 9.3",
"cov": "Partial",
"note": "Reporting content not templated",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GO-5",
"exp": "AI risks identified, documented, and updated",
"where": "SRA; GP 5.3 (annual review); SRA 5 (next review date)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GO-6",
"exp": "Testing and monitoring of AI use, performance, limits, including on change",
"where": "GP 5.4, 9.1; SRA 3, 4; TF 1 to 6; Log",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra",
"tf",
"log"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GO-7",
"exp": "Governance covers internal, external, and embedded AI",
"where": "GP 1.2, 5.1; FbF 2.1",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"fbf"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "AI-1",
"exp": "Inventory of AI systems, tools, models, or functions exists",
"where": "Inventory",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"inv"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "AI-2",
"exp": "Business purpose and role of AI per use case",
"where": "Inventory (Use Case); SRA 2",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"inv",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "AI-3",
"exp": "Use classified as internal, customer-facing, decision-support, or decision-making",
"where": "Inventory; SRA 2 (Reliance and Human Oversight)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"inv",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "AI-4",
"exp": "Risk-tiering process (CSBS worksheet)",
"where": "Overview 2.5; GP 3; SRA 4",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra",
"ov"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "AI-5",
"exp": "How and where AI is used in processes or products",
"where": "SRA 2 (Deployment Context, Scope)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "AI-6",
"exp": "Awareness of AI embedded in third-party products",
"where": "Vendor AI Profile; GP 5.1, 8.1; Inventory instructions; FbF 2.1 to 2.3",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"inv",
"vp",
"fbf"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GE-1 / GE-2",
"exp": "Whether GenAI, LLMs, or similar tools are used, and for what purposes",
"where": "GP 7.1; FbF 2.1; Inventory",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"inv",
"fbf"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GE-3",
"exp": "Public, private, internal, or vendor-provided tools",
"where": "FbF 2.1 (enterprise vs consumer); SRA 3 (Model Source and Hosting)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"sra",
"fbf"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GE-4",
"exp": "Controls over data entered into GenAI tools",
"where": "GP 2, 5.1, 7.2",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GE-5",
"exp": "Oversight of GenAI outputs",
"where": "GP 7.2, 7.3; SRA 3 (GenAI reliability testing)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GE-6",
"exp": "Inaccuracy, hallucination, prompt injection, data exposure identified",
"where": "GP 7, 8.1; SRA 3, 4 (Information Security Review)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GE-7",
"exp": "Monitoring, updating, or restricting GenAI use as risks change",
"where": "GP 7.4, 9.1, 9.2; TF 3, 6; Log",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"tf",
"log"
]
},
{
"f": "csbs",
"src": "CSBS Core Examiner Guide",
"ref": "GE-8",
"exp": "Agentic systems: permitted actions, human checkpoints, logging, reversibility, shutdown",
"where": "GP 7.5; SRA 2 (agentic field); GP 9.2",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: AI identification",
"exp": "Which vendor relationships involve AI and how delivered",
"where": "FbF 2.1, 2.2; Inventory; Vendor AI Profile",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"inv",
"vp",
"fbf"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: AI due diligence",
"exp": "Data provenance, use, privacy, security, IP, explainability limits, model changes, dependencies",
"where": "GP 8.1; Vendor AI Profile; SRA 3",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"vp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: Roles and responsibilities",
"exp": "Institution, vendor, and shared responsibilities for monitoring, incidents, remediation",
"where": "GP 8.1, 8.2 (responsibility allocation)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: Contract terms",
"exp": "Data rights, usage limits, model changes, incident disclosure, audit, termination, fallback, pause or revert",
"where": "GP 8.2",
"cov": "Partial",
"note": "v1.7: exit and termination terms are not explicit in GP 8.2 (see OCC 2023-17 Termination row); other contract terms are covered.",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: Data use",
"exp": "Whether institution data may be retained, shared, or used to train AI",
"where": "GP 8.1, 8.2; SRA 3",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: Vendor changes",
"exp": "Material vendor AI changes communicated and assessed",
"where": "GP 5.4, 7.4, 8.2, 9.2",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: Ongoing monitoring",
"exp": "Vendor AI performance, changes, incidents monitored over time",
"where": "GP 8.3, 9.1; TF 6; Log",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"tf",
"log"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: Output oversight",
"exp": "Ability to validate, challenge, or benchmark vendor outputs",
"where": "GP 6.2 (reason codes); SRA 4; TF 1, 2, 4",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra",
"tf"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: Concentration and contingency",
"exp": "Fallback if a critical AI vendor changes, degrades, or becomes unavailable",
"where": "GP 5.2 (contingency plan), 8.2; SRA 4",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Third-Party",
"ref": "TP: GenAI vendor risks",
"exp": "Data exposure, content provenance, value-chain opacity, prompt access",
"where": "GP 7, 8.1; SRA 3",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Model Risk",
"ref": "MR: Scope and intended use",
"exp": "Model risk concepts applied; purpose and decision context defined",
"where": "SRA 2; Overview 2.3",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"sra",
"ov"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Model Risk",
"ref": "MR: Assumptions and limitations",
"exp": "Training data dependencies, performance boundaries",
"where": "SRA 3 (Training Data, Observed Limitations)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Model Risk",
"ref": "MR: Performance change and monitoring",
"exp": "Drift, degradation, feedback loops, unintended outcomes",
"where": "GP 9.1, 9.2; TF 6; Log",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"tf",
"log"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Model Risk",
"ref": "MR: Validation and testing",
"exp": "Validation tailored to use and risk, including vendor tools",
"where": "GP 5.2; SRA 4; TF 1 to 5",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra",
"tf"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Model Risk",
"ref": "MR: Human challenge",
"exp": "Meaningful review, escalation, override",
"where": "SRA 2; GP 7.5; TF 2",
"cov": "Partial",
"note": "v1.4: TF 2 tests review and override; fuller specification deferred (G16)",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra",
"tf"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Model Risk",
"ref": "MR: Explainability",
"exp": "Explainability limits understood",
"where": "SRA 3 (Adverse Action Explainability); GP 6.2",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Model Risk",
"ref": "MR: Vendor models",
"exp": "Independent assessment of vendor model performance",
"where": "GP 6.2, 8.3; SRA 4; TF 1, 2; Vendor AI Profile",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"vp",
"sra",
"tf"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Model Risk",
"ref": "MR: GenAI outputs",
"exp": "Confabulation, overreliance, non-repeatable outputs, out-of-scope use",
"where": "GP 7.2; SRA 3",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Consumer Protection",
"ref": "CP: Consumer impact and decision influence",
"exp": "Customer-facing AI and AI influencing consumer decisions",
"where": "Inventory; SRA 2",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"inv",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Consumer Protection",
"ref": "CP: Specific reasons",
"exp": "Specific, accurate reasons for adverse actions, pricing, servicing decisions",
"where": "GP 6.2; SRA 3",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Consumer Protection",
"ref": "CP: Transparency and notices",
"exp": "AI does not obscure reasoning; notices where required",
"where": "GP 6.5 (state notice and explanation)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Consumer Protection",
"ref": "CP: Data and proxy risks",
"exp": "Data and proxies leading to unfair outcomes",
"where": "GP 6.1; SRA 3 (Proxy Variable Results)",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Consumer Protection",
"ref": "CP: Outcome monitoring",
"exp": "Outcome differences across products, channels, groups",
"where": "GP 6.3; TF 4, 6",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"tf"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Consumer Protection",
"ref": "CP: Consumer communications",
"exp": "AI-generated content reviewed for accuracy and legal consistency",
"where": "GP 7.2",
"cov": "Strong",
"note": "",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp"
]
},
{
"f": "csbs",
"src": "CSBS Nonbank Supplement: Consumer Protection",
"ref": "CP: Human review and vendor impacts",
"exp": "Meaningful human review; oversight of vendor AI consumer effects",
"where": "GP 6, 8; SRA 2; TF 2",
"cov": "Partial",
"note": "v1.4: TF 2 adds human review testing; fuller specification deferred (G16)",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework",
"arts": [
"gp",
"sra",
"tf"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.1",
"exp": "Defined purpose and permitted use; inventory with owner, provider, permissions, fail-over",
"where": "SRA 2, 4 (Ability to Disable and Contingency Plan); Inventory; GP 5.2, 7.5",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"inv",
"sra"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.2",
"exp": "Risk classification: consequence, reversibility, impact, autonomy, permissions, data sensitivity, explainability, provenance",
"where": "Overview 2.5; GP 3; SRA 4 (Risk Level Assigned)",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"sra",
"ov"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.3",
"exp": "HITL and HOTL controls: competent reviewers with authority; meaningful review; log overrides",
"where": "GP 7.5; SRA 2; TF 2, 6",
"cov": "Partial",
"note": "v1.4: overrides recorded and monitored in TF; fuller specification deferred (G16)",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"sra",
"tf"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.4",
"exp": "Governance and accountability: board, accountable executives, use-case owners, approval authority",
"where": "GP 4, 5.2",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.5",
"exp": "MRM extensions: non-determinism, drift from prompt or vendor updates, repeated testing",
"where": "GP 7.3, 7.4; SRA 3; TF 3, 6; Log",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"sra",
"tf",
"log"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.6",
"exp": "Data governance: lineage, licensing, quality, representativeness; approved data sources",
"where": "SRA 3 (Training Data, Model Source and Hosting); GP 2",
"cov": "Partial",
"note": "Data quality and representativeness are covered in SRA 3 and the Testing File; data lineage, licensing, and approved data sources are not explicit FRAME requirements.",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"sra"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.7",
"exp": "Privacy: memorization, sensitive inference, retention of prompts and logs, vendor data use",
"where": "GP 2, 7.2, 8.1, 8.2",
"cov": "Partial",
"note": "v1.7: GP 2, 7.2, 8.1, and 8.2 cover approved tools, prohibited inputs, and vendor data use; memorization, sensitive inference, and retention of prompts and logs are not addressed explicitly.",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.8",
"exp": "Compliance: consumer compliance for customer-facing SI; hallucination controls on fees, rates, status",
"where": "GP 6, 7.2",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.9",
"exp": "Third-party: scope of authority, incident vocabulary and timelines, contract terms, change notice, exit",
"where": "GP 8",
"cov": "Partial",
"note": "v1.7: exit and termination terms are not explicit in GP 8.2 (see OCC 2023-17 Termination row); other contract terms are covered.",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.10",
"exp": "Operational resilience: kill switches, circuit breakers, fallback, rollback, customer remediation",
"where": "GP 5.2, 7.5, 8.2, 9.3; SRA 4",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"sra"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.11",
"exp": "Cybersecurity: prompt injection, poisoning, leakage, excessive agency, non-human identities",
"where": "GP 4 (Information Security), 5.2, 7.5; SRA 4",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"sra"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.12",
"exp": "Performance monitoring: accuracy, hallucination, complaints, overrides, drift; thresholds",
"where": "GP 9.1, 9.2; TF 6; Log",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"tf",
"log"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.13",
"exp": "Testing across design, pre-deployment, production; red teaming",
"where": "SRA 3, 4; TF 1 to 6",
"cov": "Partial",
"note": "v1.4: pre-deployment and production retesting in TF; misuse and prompt injection testing in TF 3; red teaming not named (was Gap)",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"sra",
"tf"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.14",
"exp": "Documentation and auditability: traceability of inputs, outputs, tool calls, approvals; version control",
"where": "GP 7.3, 7.5; SRA; TF 3; Log",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"sra",
"tf",
"log"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.15",
"exp": "Internal audit and independent challenge",
"where": "SRA 4 (independent assessment); GP 4 (Internal Audit); TF 1 (independence)",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"sra",
"tf"
]
},
{
"f": "fed",
"src": "OCC 2026-54 Super Intelligence Framework",
"ref": "2.16",
"exp": "Reporting and transparency: escalation thresholds; reconcile reports to inventory and incidents",
"where": "GP 9.2, 9.3; Inventory reconciliation; Log",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html",
"arts": [
"gp",
"inv",
"log"
]
},
{
"f": "fed",
"src": "Interagency Model Risk Guidance (SR 26-2 / OCC 2026-13 / FIL-15-2026)",
"ref": "III",
"exp": "Model risk assessed individually and in aggregate; effective challenge",
"where": "GP 3, 4; SRA 4",
"cov": "Partial",
"note": "Applies to non-generative AI; most relevant to banks over $30B",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm",
"arts": [
"gp",
"sra"
]
},
{
"f": "fed",
"src": "Interagency Model Risk Guidance (SR 26-2 / OCC 2026-13 / FIL-15-2026)",
"ref": "IV Development",
"exp": "Clear purpose; testing matched to complexity and materiality",
"where": "SRA 2, 3",
"cov": "Strong",
"note": "",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm",
"arts": [
"sra"
]
},
{
"f": "fed",
"src": "Interagency Model Risk Guidance (SR 26-2 / OCC 2026-13 / FIL-15-2026)",
"ref": "IV Use",
"exp": "Users understand limits; use beyond purpose needs review",
"where": "SRA 2 (Deployment Scope), 3 (Limitations); GP 5.3",
"cov": "Strong",
"note": "",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm",
"arts": [
"gp",
"sra"
]
},
{
"f": "fed",
"src": "Interagency Model Risk Guidance (SR 26-2 / OCC 2026-13 / FIL-15-2026)",
"ref": "V Validation",
"exp": "Validation before use: conceptual soundness, outcomes analysis, monitoring",
"where": "GP 5.2; SRA 4; TF",
"cov": "Strong",
"note": "",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm",
"arts": [
"gp",
"sra",
"tf"
]
},
{
"f": "fed",
"src": "Interagency Model Risk Guidance (SR 26-2 / OCC 2026-13 / FIL-15-2026)",
"ref": "V Monitoring",
"exp": "Ongoing monitoring scaled to materiality",
"where": "GP 9.1; TF 6",
"cov": "Strong",
"note": "",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm",
"arts": [
"gp",
"tf"
]
},
{
"f": "fed",
"src": "Interagency Model Risk Guidance (SR 26-2 / OCC 2026-13 / FIL-15-2026)",
"ref": "VI Roles",
"exp": "Accountability across the life cycle; independence; internal audit",
"where": "GP 4 (including Internal Audit)",
"cov": "Strong",
"note": "",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm",
"arts": [
"gp"
]
},
{
"f": "fed",
"src": "Interagency Model Risk Guidance (SR 26-2 / OCC 2026-13 / FIL-15-2026)",
"ref": "VI Inventory",
"exp": "Inventory sufficient to understand risk individually and in aggregate",
"where": "Inventory",
"cov": "Strong",
"note": "",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm",
"arts": [
"inv"
]
},
{
"f": "fed",
"src": "Interagency Model Risk Guidance (SR 26-2 / OCC 2026-13 / FIL-15-2026)",
"ref": "VI Documentation and policies",
"exp": "Documentation, exceptions, remediation; policies set risk expectations",
"where": "GP 9.3, 10.2; SRA; TF 5",
"cov": "Strong",
"note": "",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm",
"arts": [
"gp",
"sra",
"tf"
]
},
{
"f": "fed",
"src": "Interagency Model Risk Guidance (SR 26-2 / OCC 2026-13 / FIL-15-2026)",
"ref": "VII Vendor products",
"exp": "Vendor models still validated; understand and monitor outcomes; justify customizations",
"where": "GP 6.2, 8; SRA 4; TF 1, 2; Vendor AI Profile",
"cov": "Strong",
"note": "",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm",
"arts": [
"gp",
"vp",
"sra",
"tf"
]
},
{
"f": "fed",
"src": "OCC 2023-17 Third-Party Guidance",
"ref": "Planning",
"exp": "Assess risks before entering the relationship",
"where": "GP 8.1; FbF 2.2 (vendor-first on-ramp)",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2023/bulletin-2023-17.html",
"arts": [
"gp",
"fbf"
]
},
{
"f": "fed",
"src": "OCC 2023-17 Third-Party Guidance",
"ref": "Due diligence",
"exp": "Evaluate the third party before engagement",
"where": "GP 8.1; Vendor AI Profile",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2023/bulletin-2023-17.html",
"arts": [
"gp",
"vp"
]
},
{
"f": "fed",
"src": "OCC 2023-17 Third-Party Guidance",
"ref": "Contract negotiation",
"exp": "Contract terms covering rights, performance, audit, data, incidents, termination",
"where": "GP 8.2",
"cov": "Partial",
"note": "v1.7: exit and termination terms are not explicit in GP 8.2 (see OCC 2023-17 Termination row); other contract terms are covered.",
"url": "https://www.occ.gov/news-issuances/bulletins/2023/bulletin-2023-17.html",
"arts": [
"gp"
]
},
{
"f": "fed",
"src": "OCC 2023-17 Third-Party Guidance",
"ref": "Ongoing monitoring",
"exp": "Monitor performance and risk over the relationship",
"where": "GP 8.3; TF 6; Log",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2023/bulletin-2023-17.html",
"arts": [
"gp",
"tf",
"log"
]
},
{
"f": "fed",
"src": "OCC 2023-17 Third-Party Guidance",
"ref": "Termination",
"exp": "Plan for exit and transition",
"where": "GP 5.5, 8.2 (disable, notice of end of life)",
"cov": "Partial",
"note": "Exit plan not explicit",
"url": "https://www.occ.gov/news-issuances/bulletins/2023/bulletin-2023-17.html",
"arts": [
"gp"
]
},
{
"f": "fed",
"src": "OCC 2023-17 Third-Party Guidance",
"ref": "Oversight and documentation",
"exp": "Board and management oversight; independent reviews; records",
"where": "GP 4, 10",
"cov": "Strong",
"note": "",
"url": "https://www.occ.gov/news-issuances/bulletins/2023/bulletin-2023-17.html",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "SI governance program",
"exp": "Formal, documented SI governance program",
"where": "GP (all)",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "SI inventory",
"exp": "Inventory of SI use cases with purpose and scope tracking",
"where": "Inventory; GP 5.1",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp",
"inv"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Risk identification",
"exp": "Identify SI risks",
"where": "SRA; GP 3",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp",
"sra"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Data governance",
"exp": "Apply data governance to SI",
"where": "GP 2 (Data Is Protected); SRA 3",
"cov": "Partial",
"note": "GP 2 covers data protection and approved tools; SRA 3 records training data. Broader data governance (quality, lineage) is only partly covered.",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp",
"sra"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Design, training, testing, validation",
"exp": "Govern model design, training, testing, validation",
"where": "SRA 3, 4; GP 5.2; TF",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp",
"sra",
"tf"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Change management",
"exp": "Change controls for models, systems, use cases",
"where": "GP 5.4, 7.3, 7.4",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Monitoring, audit, oversight",
"exp": "Monitor, audit, oversee SI; assess performance; post-deployment monitoring and retirement",
"where": "GP 4 (Internal Audit), 5.5, 9.1; TF 6; Log",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp",
"tf",
"log"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Security risk assessment",
"exp": "Adversarial manipulation, model inversion, data leakage, prompt injection, training data integrity",
"where": "GP 5.2, 8.1; SRA 4 (Information Security Review)",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp",
"sra"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Safeguards and segregation of duties",
"exp": "Implement safeguards and segregation of duties",
"where": "GP 4 (roles, RACI); SRA 4 (independent assessment)",
"cov": "Partial",
"note": "Segregation of duties not stated explicitly",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp",
"sra"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Designated owner, annual review",
"exp": "Owner reviews the program at least annually",
"where": "GP cover table (Policy Owner, annual review), 10.1",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Third-party SI",
"exp": "Controls on third-party SI no less protective (with Section 3.14 vendor responsibility)",
"where": "GP 8.2 (GSE flow-down)",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Disclosure on request",
"exp": "Disclose SI types, purpose, manner, safeguards",
"where": "GP 10.4",
"cov": "Strong",
"note": "",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement Section 4 (SI)",
"ref": "Confidential information",
"exp": "SI outputs derived from Confidential Information treated as Confidential Information",
"where": "GP 2 (Data Is Protected)",
"cov": "Partial",
"note": "Outputs not addressed explicitly",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Fannie Mae Supplement (incident notice)",
"ref": "Section 5 incident",
"exp": "Cyber incident notice within 36 hours; follow-up details",
"where": "GP 8.2, 9.3",
"cov": "Partial",
"note": "v1.7: GP 8.2 and 9.3 cover the 36-hour notice and internal response; the Supplement's follow-up reporting details are left to the organization.",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Policies",
"exp": "Written AI/ML policies approved by senior management (CIO, CTO, CISO, CRO or equivalent)",
"where": "GP cover table; FbF 6 (policy approval)",
"cov": "Strong",
"note": "",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp",
"fbf"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Communication",
"exp": "Policies communicated to staff in areas using AI/ML",
"where": "GP 10.3 (training); GP 4 (All Employees and Contractors)",
"cov": "Partial",
"note": "v1.7: GP 10.3 trains staff with governance roles and GP 4 tells all employees to use only approved tools; communicating the policy to all personnel in areas that use AI/ML is not explicit.",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Policy owner and review",
"exp": "Policy owner reviews at least annually",
"where": "GP 10.1",
"cov": "Strong",
"note": "",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Governance framework",
"exp": "Map, measure, and manage AI risk; legal requirements; roles",
"where": "Overview 4; GP",
"cov": "Strong",
"note": "",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp",
"ov"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Threat assessment",
"exp": "Assess threats such as data poisoning and adversarial inputs",
"where": "GP 4, 5.2; SRA 4",
"cov": "Strong",
"note": "",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp",
"sra"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Monitoring and audits",
"exp": "Monitor performance, breaches, and bias; internal audits",
"where": "GP 4 (Internal Audit), 9.1; TF 6; Log",
"cov": "Strong",
"note": "",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp",
"tf",
"log"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Disclosure on request",
"exp": "Promptly disclose AI/ML used, purpose, manner, safeguards",
"where": "GP 10.4",
"cov": "Strong",
"note": "",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "External audits",
"exp": "Internal and external audits of AI/ML",
"where": "GP 4 (Internal Audit)",
"cov": "Partial",
"note": "FRAME covers internal assurance; external audit is left to the organization's audit plan.",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Indemnification",
"exp": "Indemnify Freddie Mac for losses from AI/ML use",
"where": "Overview 5 (noted)",
"cov": "Partial",
"note": "Contractual; awareness only",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"ov"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Audit standards",
"exp": "Audits against NIST SP 800-53 and ISO 27001",
"where": "GP 4 (Information Security); SRA 4 (Information Security Review)",
"cov": "Partial",
"note": "FRAME does not name NIST SP 800-53 or ISO 27001; organizations rely on their information security program.",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp",
"sra"
]
},
{
"f": "gse",
"src": "Freddie Mac Guide 1302.8",
"ref": "Segregation of duties",
"exp": "Segregation of duties for AI/ML",
"where": "TF Before You Start (independent testing); GP 5.2 (independent validation); GP 4 RACI",
"cov": "Partial",
"note": "Independence is required for testing and validation; FRAME has no general segregation-of-duties requirement for AI operations.",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8",
"arts": [
"gp",
"tf"
]
}
],
"sources": [
{
"id": "S01",
"name": "Freddie Mac Single-Family Seller/Servicer Guide Section 1302.8 (Bulletin 2025-16)",
"issuer": "Freddie Mac",
"date": "Issued Dec 3, 2025; effective Mar 3, 2026",
"url": "https://guide.freddiemac.com/app/guide/section/1302.8"
},
{
"id": "S02",
"name": "Fannie Mae Information Security and Business Resiliency Supplement, October 21, 2026 edition (Bulletin 26-01), Section 4 Super Intelligence",
"issuer": "Fannie Mae",
"date": "Published Oct 21, 2026; full implementation by Jan 18, 2027",
"url": "https://www.fanniemae.com/media/document/pdf/information-security-and-business-resiliency-supplement-0127"
},
{
"id": "S03",
"name": "SR 26-2: Revised Guidance on Model Risk Management",
"issuer": "Federal Reserve (with OCC, FDIC)",
"date": "Apr 17, 2026",
"url": "https://www.federalreserve.gov/supervisionreg/srletters/SR2602.htm"
},
{
"id": "S04",
"name": "OCC Bulletin 2023-17: Third-Party Relationships: Interagency Guidance on Risk Management",
"issuer": "OCC, Federal Reserve, FDIC",
"date": "Jun 6, 2023",
"url": "https://www.occ.gov/news-issuances/bulletins/2023/bulletin-2023-17.html"
},
{
"id": "S05",
"name": "CSBS Artificial Intelligence Supervisory Framework (Core Examiner Guide v1.0; Nonbank AI Supplements; Use Case Risk Tiering Worksheet)",
"issuer": "Conference of State Bank Supervisors",
"date": "Approved Aug 2026; released Sep 16, 2026",
"url": "https://www.csbs.org/csbs-artificial-intelligence-supervisory-framework"
},
{
"id": "S06",
"name": "OCC Bulletin 2026-54: Super Intelligence Supervisory Framework",
"issuer": "OCC",
"date": "Nov 4, 2026",
"url": "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html"
}
],
"overview": {
"Purpose": "Shows where each FRAME artifact supports an examiner or GSE expectation, and where coverage is still partial. Use it to plan evidence, not as a compliance checklist.",
"Frameworks covered": "CSBS AI Supervisory Framework (Core Examiner Guide v1.0 and Nonbank AI Supplements); OCC Bulletin 2026-54 Super Intelligence Supervisory Framework; interagency model risk guidance (SR 26-2 / OCC 2026-13 / FDIC FIL-15-2026); OCC 2023-17 third-party guidance; Fannie Mae Information Security and Business Resiliency Supplement Section 4 (Super Intelligence) and incident notice; Freddie Mac Guide Section 1302.8.",
"Coverage ratings": "Strong: FRAME artifacts address the expectation directly. \nPartial: addressed in part, or evidence depends on organization-specific work. \nGap: not yet addressed.",
"Applicability": "The interagency model risk guidance is most relevant to banks over $30 billion and excludes generative and agentic AI. The CSBS framework is discretionary by state. OCC 2026-54 creates no new requirements. GSE requirements are contractual for approved Seller/Servicers.",
"Section references": "Section numbers refer to FRAME v1.8 (GP = Governance Policy; SRA = System Risk Assessment; FbF = FRAME by FRAME, the combined Getting Started and Implementation Guide: Sections 1 to 4 getting started, Sections 5 to 10 artifact guidance; TF = System Performance and Fairness Testing File; Log = Incident and Change Management Log)."
},
"version": "Industry Framework Crosswalk v1.0 (December 2026), mapping FRAME v1.8",
"nist": [
{
"fn": "GOVERN",
"sub": "GOVERN 1.1",
"concept": "Legal and regulatory requirements are documented",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "GOVERN",
"sub": "GOVERN 1.2",
"concept": "Organizational commitments to trustworthy AI are established and documented",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "GOVERN",
"sub": "GOVERN 1.3",
"concept": "AI risk tolerance is documented and aligned with organizational risk appetite",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "GOVERN",
"sub": "GOVERN 2.1",
"concept": "Roles and responsibilities for AI governance are established and communicated",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "GOVERN",
"sub": "GOVERN 2.3",
"concept": "Accountability for AI risk management is assigned at senior levels",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "GOVERN",
"sub": "GOVERN 3.1",
"concept": "AI development teams include diverse expertise including compliance and risk",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "GOVERN",
"sub": "GOVERN 2.2",
"concept": "Organizational teams are aware of AI policies and risk management responsibilities",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "GOVERN",
"sub": "GOVERN 1.4",
"concept": "Organizational risk management processes integrate AI risk",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "GOVERN",
"sub": "GOVERN 6.1",
"concept": "AI vendor due diligence includes risk management and regulatory compliance requirements",
"codes": [
"gp",
"sra"
],
"arts": [
"Governance Policy",
"System Risk Assessment"
]
},
{
"fn": "GOVERN",
"sub": "GOVERN 6.2",
"concept": "Contingency processes address failures or incidents in higher-risk third-party AI systems, supported by vendor contract provisions",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "MAP",
"sub": "MAP 1.1",
"concept": "Intended purpose and deployment context are documented for each AI system",
"codes": [
"sra"
],
"arts": [
"System Risk Assessment"
]
},
{
"fn": "MAP",
"sub": "MAP 1.5",
"concept": "Organizational risk tolerance is applied to AI system context-setting",
"codes": [
"gp",
"sra"
],
"arts": [
"Governance Policy",
"System Risk Assessment"
]
},
{
"fn": "MAP",
"sub": "MAP 2.3",
"concept": "Scientific and engineering principles are applied to AI system development",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MAP",
"sub": "MAP 2.2",
"concept": "AI system limitations and knowledge boundaries are documented",
"codes": [
"sra"
],
"arts": [
"System Risk Assessment"
]
},
{
"fn": "MAP",
"sub": "MAP 3.2",
"concept": "Potential costs of AI errors, including impacts on individuals and groups, are identified and documented",
"codes": [
"sra"
],
"arts": [
"System Risk Assessment"
]
},
{
"fn": "MAP",
"sub": "MAP 3.3",
"concept": "Targeted application scope (where the system will and will not be used, including populations served) is specified and documented",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MAP",
"sub": "MAP 4.1",
"concept": "Legal and technology risks of AI components, including third-party data and software, are mapped",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MAP",
"sub": "MAP 5.1",
"concept": "Likelihood and magnitude of impacts, including on specific demographic groups, are identified and documented",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MAP",
"sub": "MAP 5.2",
"concept": "Feedback about impacts (for example, consumer complaints and staff feedback) is gathered and integrated",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 1.1",
"concept": "Methods for measuring and assessing AI risks are established",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 2.1",
"concept": "Test sets, metrics, and tools used in testing and evaluation are documented",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 2.5",
"concept": "AI system performance is validated across intended populations",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 2.8",
"concept": "Transparency and accountability risks (for example, consistency and accuracy of reason codes and auditability) are examined",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 2.9",
"concept": "AI system explainability is evaluated and documented",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 2.10",
"concept": "Privacy risks of AI systems are evaluated",
"codes": [
"sra"
],
"arts": [
"System Risk Assessment"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 2.11",
"concept": "AI systems are evaluated for bias and fairness",
"codes": [
"sra",
"tf"
],
"arts": [
"System Risk Assessment",
"Testing File"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 2.13",
"concept": "Effectiveness of the testing and evaluation metrics and processes is evaluated and documented",
"codes": [
"tf"
],
"arts": [
"Testing File"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 3.1",
"concept": "AI performance is tracked and monitored on an ongoing basis",
"codes": [
"tf"
],
"arts": [
"Testing File"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 3.2",
"concept": "Risk tracking approaches are considered where AI risks are hard to measure or metrics are not yet available",
"codes": [
"tf"
],
"arts": [
"Testing File"
]
},
{
"fn": "MEASURE",
"sub": "MEASURE 4.1",
"concept": "Measurement reflects the deployment context and input from domain experts (for example, compliance and fair lending), and results reach decision-makers",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "MANAGE",
"sub": "MANAGE 1.1",
"concept": "A determination is made whether the AI system achieves its intended purpose and whether deployment should proceed",
"codes": [
"gp"
],
"arts": [
"Governance Policy"
]
},
{
"fn": "MANAGE",
"sub": "MANAGE 1.3",
"concept": "Responses to identified AI risks are implemented and documented",
"codes": [
"log"
],
"arts": [
"Incident and Change Log"
]
},
{
"fn": "MANAGE",
"sub": "MANAGE 2.2",
"concept": "Mechanisms are in place and applied to sustain the value of deployed AI systems",
"codes": [
"gp",
"sra",
"tf",
"log"
],
"arts": [
"Governance Policy",
"System Risk Assessment",
"Testing File",
"Incident and Change Log"
]
},
{
"fn": "MANAGE",
"sub": "MANAGE 2.4",
"concept": "Mechanisms and responsibilities exist to disengage or deactivate AI systems that perform outside intended use, and incidents are addressed",
"codes": [
"log"
],
"arts": [
"Incident and Change Log"
]
},
{
"fn": "MANAGE",
"sub": "MANAGE 3.1",
"concept": "AI risks from third-party systems are managed on an ongoing basis",
"codes": [
"gp",
"sra",
"tf",
"log"
],
"arts": [
"Governance Policy",
"System Risk Assessment",
"Testing File",
"Incident and Change Log"
]
},
{
"fn": "MANAGE",
"sub": "MANAGE 3.2",
"concept": "Pre-trained models used in development, including vendor and foundation models, are monitored as part of regular monitoring and maintenance",
"codes": [
"gp",
"sra",
"tf",
"log"
],
"arts": [
"Governance Policy",
"System Risk Assessment",
"Testing File",
"Incident and Change Log"
]
},
{
"fn": "MANAGE",
"sub": "MANAGE 4.1",
"concept": "Post-deployment monitoring plans are implemented, including input from users, appeal and override, decommissioning, incident response, recovery, and change management",
"codes": [
"tf",
"log"
],
"arts": [
"Testing File",
"Incident and Change Log"
]
},
{
"fn": "MANAGE",
"sub": "MANAGE 4.2",
"concept": "Lessons from AI incidents are used to improve risk management",
"codes": [
"gp",
"sra",
"tf",
"log"
],
"arts": [
"Governance Policy",
"System Risk Assessment",
"Testing File",
"Incident and Change Log"
]
},
{
"fn": "MANAGE",
"sub": "MANAGE 4.3",
"concept": "Incidents and errors are communicated to relevant parties, including affected consumers, and processes for tracking, responding to, and recovering from them are followed and documented",
"codes": [
"log"
],
"arts": [
"Incident and Change Log"
]
}
],
"fams": [
{
"id": "gse",
"label": "Fannie Mae and Freddie Mac",
"short": "GSEs",
"sub": "Seller/servicer AI governance requirements"
},
{
"id": "csbs",
"label": "CSBS state examiners",
"short": "CSBS",
"sub": "AI Supervisory Framework and nonbank supplements"
},
{
"id": "fed",
"label": "Federal guidance",
"short": "Federal",
"sub": "OCC, model risk and third-party guidance"
}
],
"fns": [
{
"id": "GOVERN",
"label": "Govern",
"desc": "Organizational policies, accountability and AI risk culture"
},
{
"id": "MAP",
"label": "Map",
"desc": "Context-setting and risk identification for each AI system"
},
{
"id": "MEASURE",
"label": "Measure",
"desc": "Testing, validation and ongoing performance monitoring"
},
{
"id": "MANAGE",
"label": "Manage",
"desc": "Risk response, escalation, incidents and vendor oversight"
}
],
"arts": [
{
"id": "gp",
"name": "Governance Policy",
"kind": "ARTIFACT",
"primary": [
"GOVERN"
],
"step": 2,
"tile": true,
"filter": true
},
{
"id": "inv",
"name": "AI System Inventory",
"kind": "ARTIFACT",
"primary": [
"MAP"
],
"step": 3,
"tile": true,
"filter": true
},
{
"id": "sra",
"name": "System Risk Assessment",
"kind": "ARTIFACT",
"primary": [
"MAP",
"MEASURE"
],
"step": 5,
"tile": true,
"filter": true
},
{
"id": "tf",
"name": "Performance and Fairness Testing File",
"kind": "ARTIFACT",
"primary": [
"MEASURE"
],
"step": 6,
"tile": true,
"filter": true
},
{
"id": "log",
"name": "Incident and Change Management Log",
"kind": "ARTIFACT",
"primary": [
"MANAGE"
],
"step": 7,
"tile": true,
"filter": true
},
{
"id": "vp",
"name": "Vendor AI Profile",
"kind": "COMPANION",
"primary": [],
"step": 4,
"tile": true,
"filter": true
},
{
"id": "fbf",
"name": "FRAME by FRAME guide",
"kind": "COMPANION",
"primary": [],
"step": 1,
"tile": true,
"filter": false
},
{
"id": "cw",
"name": "Industry Framework Crosswalk",
"kind": "COMPANION",
"primary": [],
"step": 0,
"tile": true,
"filter": false
},
{
"id": "ov",
"name": "FRAME Overview",
"kind": "START HERE",
"primary": [],
"step": 1
}
],
"steps": [
{
"label": "Understand",
"title": "FRAME Overview and FRAME by FRAME",
"format": "DOCX",
"tier": "Everyone starts here",
"arts": [
"ov",
"fbf"
],
"nist": [
"All four functions"
],
"what": "The Overview explains what FRAME is, its five artifacts, its risk tiers and how it connects to NIST and other frameworks. FRAME by FRAME is the step-by-step guide for implementation in your organization. Starting here gives everyone the same picture of what FRAME covers and where your organization stands today.",
"dlName": "the FRAME Overview and FRAME by FRAME guide (.docx)",
"video": {
"title": "FRAME in four minutes",
"artifact": "OVERVIEW",
"len": "4 min",
"status": "Draft ready"
},
"samples": [],
"hideExample": true,
"short": "Overview and guide",
"proves": "That AI governance is a deliberate program with a plan and a sponsor, not a reaction to the next examiner request.",
"watch": "Trying to complete every artifact at once. Start with your highest-impact AI, usually vendor products, and build from there."
},
{
"label": "Govern",
"title": "Governance Policy",
"format": "DOCX",
"tier": "One per organization",
"arts": [
"gp"
],
"nist": [
"Govern (primary)",
"Measure 1.1",
"Manage 1.1"
],
"what": "One policy for the whole organization: roles, risk tiers, approvals, fair lending, generative and agentic AI controls, and vendor contract terms. It sets the rules every other artifact follows. Adapt it, review it with counsel and adopt it as your own.",
"dlName": "the Governance Policy (.docx)",
"video": {
"title": "Adopting the Governance Policy",
"artifact": "GOVERNANCE POLICY",
"len": "2–3 min",
"status": "Planned"
},
"samples": [],
"short": "Governance Policy",
"proves": "A formal, approved AI governance program with an owner and an annual review, which examiners and investors expect.",
"watch": "Adopting the template word for word. A policy that doesn’t match how you actually operate creates commitments you can’t keep."
},
{
"label": "Inventory",
"title": "AI System Inventory",
"format": "XLSX",
"tier": "Every AI use case",
"arts": [
"inv"
],
"nist": [
"Map (primary)"
],
"what": "One list of every AI use case in the organization, one row per use case. You can’t govern AI you don’t know about, and most of it arrives inside vendor products.",
"dlName": "the AI System Inventory (.xlsx)",
"video": {
"title": "Building your AI System Inventory",
"artifact": "AI SYSTEM INVENTORY",
"len": "2–3 min",
"status": "Planned"
},
"samples": [
{
"t": "Prairie Gate AI System Inventory",
"d": "Three use cases across two products, each with an owner, monitor and risk tier."
}
],
"short": "AI System Inventory",
"proves": "That you know where AI is used, what it does and who is accountable for it. It is often the first thing examiners and investors ask for.",
"watch": "Treating it as a one-time exercise."
},
{
"label": "Vendor",
"title": "Vendor AI Profile",
"format": "DOCX",
"tier": "Each vendor AI product",
"arts": [
"vp"
],
"nist": [
"Govern 6.1 (vendor due diligence)",
"Manage 3.1 (third-party risk)"
],
"what": "A standard questionnaire vendors complete once, covering product facts, intended uses, oversight design and the vendor’s own validation, mapped to the System Risk Assessment.",
"dlName": "the Vendor AI Profile (.docx)",
"video": {
"title": "Requesting a Vendor AI Profile",
"artifact": "VENDOR AI PROFILE",
"len": "2–3 min",
"status": "Planned"
},
"samples": [
{
"t": "Northline Vendor AI Profile",
"d": "A loan origination system vendor completes the profile for its document AI feature."
},
{
"t": "Brightwork: when there is no profile",
"d": "A general-purpose provider declined; its SOC 2 report, data protection terms and admin guide were used instead."
}
],
"short": "Vendor AI Profile",
"proves": "Due diligence on third-party AI: what it does, how it was validated and how the vendor will tell you about changes and incidents.",
"watch": "Treating the vendor’s answers as your assessment. The profile is an input; your organization still decides how it uses and oversees the AI."
},
{
"label": "Assess",
"title": "System Risk Assessment",
"format": "DOCX",
"tier": "Each product and use case",
"arts": [
"sra"
],
"nist": [
"Map (primary)",
"Measure (primary)",
"Govern 6.1"
],
"what": "A documented review and risk tier for each AI product and each of its use cases: how it is used, how people oversee it, what could go wrong and how it was tested. Not every AI tool carries the same risk, and this is where you decide how much oversight each use gets.",
"dlName": "the System Risk Assessment (.docx)",
"video": {
"title": "Completing a System Risk Assessment",
"artifact": "SYSTEM RISK ASSESSMENT",
"len": "2–3 min",
"status": "Planned"
},
"samples": [
{
"t": "Assessment AIS-001: Northline LOS",
"d": "Document indexing (Medium) and income calculation (High), built from the vendor's profile."
},
{
"t": "Assessment AIS-002: WorkMate assistant",
"d": "An internal drafting assistant (Medium), assessed without a Vendor AI Profile."
}
],
"short": "System Risk Assessment",
"proves": "That you understood the AI before relying on it and set its risk tier on purpose, with legal, fairness and security risks considered.",
"watch": "Copying vendor marketing language into the assessment, or never updating it after deployment. It should change when the system does."
},
{
"label": "Test",
"title": "System Performance and Fairness Testing File",
"format": "DOCX",
"tier": "Critical and High tiers",
"arts": [
"tf"
],
"nist": [
"Measure (primary)",
"Map 5.1",
"Manage 4.1"
],
"what": "Evidence of testing before deployment and monitoring after it: performance, fairness, generative AI reliability, defects and the ongoing monitoring plan. Vendor testing shows how a product performs in general; yours shows how it performs with your data, your borrowers and your workflow.",
"dlName": "the Testing File (.docx)",
"video": {
"title": "Testing higher-risk AI",
"artifact": "TESTING FILE",
"len": "2–3 min",
"status": "Planned"
},
"samples": [
{
"t": "Testing File TF-AIS-001-UC2",
"d": "Income calculation testing, with a known defect and the compensating control set at approval."
}
],
"short": "Testing File",
"proves": "That higher-risk AI was tested for accuracy and fairness before use, and is monitored after.",
"watch": "Deciding what counts as passing only after seeing the results. Agree on the acceptance criteria before testing begins."
},
{
"label": "Monitor",
"title": "Incident and Change Management Log",
"format": "XLSX",
"tier": "Ongoing, in production",
"arts": [
"log"
],
"nist": [
"Manage (primary)",
"Manage 2.4",
"Manage 4.3"
],
"what": "The running record of what went wrong, what changed and how it was fixed, including notices, borrower remediation and lessons learned. AI keeps changing after go-live as vendors update models, data drifts and errors surface, and this is where you catch it.",
"dlName": "the Incident and Change Management Log (.xlsx)",
"video": {
"title": "Logging incidents and changes",
"artifact": "INCIDENT AND CHANGE LOG",
"len": "2–3 min",
"status": "Planned"
},
"samples": [
{
"t": "Prairie Gate Incident and Change Log",
"d": "Two incidents and three changes, including the known defect recurring in production and the vendor fix."
}
],
"short": "Incident and Change Log",
"proves": "That problems are found, fixed and reported on time, and that every change is controlled.",
"watch": "Missing vendor-initiated changes, and closing incidents without recording a lesson learned."
}
],
"downloads": [
{
"name": "FRAME Overview",
"format": "DOCX",
"kind": "Start here",
"desc": "What FRAME is, the artifacts, risk tiers and NIST alignment."
},
{
"name": "FRAME by FRAME guide",
"format": "DOCX",
"kind": "Companion",
"desc": "Step-by-step implementation guide."
},
{
"name": "Governance Policy",
"format": "DOCX",
"kind": "Artifact",
"desc": "Adaptable organization-wide AI governance policy."
},
{
"name": "AI System Inventory",
"format": "XLSX",
"kind": "Artifact",
"desc": "One row per AI use case, including vendor AI."
},
{
"name": "Vendor AI Profile",
"format": "DOCX",
"kind": "Companion",
"desc": "Standard vendor disclosure, mapped to the assessment."
},
{
"name": "System Risk Assessment",
"format": "DOCX",
"kind": "Artifact",
"desc": "Review and risk tier for each product and use case."
},
{
"name": "Performance and Fairness Testing File",
"format": "DOCX",
"kind": "Artifact",
"desc": "Pre-deployment testing and monitoring evidence."
},
{
"name": "Incident and Change Management Log",
"format": "XLSX",
"kind": "Artifact",
"desc": "Incidents, changes, remediation and retests."
},
{
"name": "Industry Framework Crosswalk",
"format": "XLSX",
"kind": "Companion",
"desc": "Every requirement mapping, ready to import."
},
{
"name": "Worked examples (sample lender)",
"format": "ZIP",
"kind": "Coming soon",
"desc": "A fictional lender's completed artifacts, end to end."
}
],
"videos": [
{
"title": "FRAME in four minutes",
"artifact": "OVERVIEW",
"len": "4 min",
"status": "Draft ready"
},
{
"title": "Adopting the Governance Policy",
"artifact": "GOVERNANCE POLICY",
"len": "2–3 min",
"status": "Planned"
},
{
"title": "Building your AI System Inventory",
"artifact": "AI SYSTEM INVENTORY",
"len": "2–3 min",
"status": "Planned"
},
{
"title": "Requesting a Vendor AI Profile",
"artifact": "VENDOR AI PROFILE",
"len": "2–3 min",
"status": "Planned"
},
{
"title": "Completing a System Risk Assessment",
"artifact": "SYSTEM RISK ASSESSMENT",
"len": "2–3 min",
"status": "Planned"
},
{
"title": "Testing higher-risk AI",
"artifact": "TESTING FILE",
"len": "2–3 min",
"status": "Planned"
},
{
"title": "Logging incidents and changes",
"artifact": "INCIDENT AND CHANGE LOG",
"len": "2–3 min",
"status": "Planned"
},
{
"title": "Answering examiners with the Crosswalk",
"artifact": "INDUSTRY CROSSWALK",
"len": "2–3 min",
"status": "Planned",
"step": 0
}
]
};
