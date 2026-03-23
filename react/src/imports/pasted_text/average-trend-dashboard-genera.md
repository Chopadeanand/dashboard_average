Design a desktop GUI application called "Average Trend Dashboard Generator" 
for Windows/Mac. This is a data analytics tool used by infrastructure project 
managers to generate PDF reports from Excel data. The UI should feel premium, 
modern, and data-forward — inspired by tools like Linear, Notion, and 
enterprise BI dashboards.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
VISUAL IDENTITY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Color Palette:
- Background:        #0D1B2A  (deep navy)
- Card/Surface:      #16213E  (slightly lighter navy)
- Accent/Header:     #0F3460  (dark blue)
- Primary Action:    #E94560  (vivid red-pink — CTA buttons)
- Info/Highlight:    #00B4D8  (cyan teal — active states, labels)
- Success:           #06D6A0  (mint green — confirmations, trends up)
- Warning:           #F5A623  (amber — hints, cautions)
- Border/Divider:    #2A3A5C  (subtle blue-gray)
- Primary Text:      #E8E8F0  (off-white)
- Secondary Text:    #9090B0  (muted lavender-gray)

Typography:
- Font: Inter (primary), JetBrains Mono (for file paths, data values)
- Heading: Inter Bold 14–16px
- Labels: Inter SemiBold 11px, uppercase tracking 0.08em
- Body/inputs: Inter Regular 13px
- Data values: JetBrains Mono Medium 13px

Corner Radius: 10px for cards, 6px for inputs/buttons, 4px for tags
Elevation: Use subtle inner borders (#2A3A5C at 1px) instead of drop shadows
Spacing: 20px page padding, 14px between sections, 10px between elements

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
WINDOW LAYOUT  (560px wide × 680px tall, fixed size)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[TOP BAR — 56px tall, bg #0F3460]
  Left: Small chart-bar icon (16×16, white) + App name "Average Trend Dashboard Generator" 
        in Inter Bold 14px, white
  Right: Minimize / Maximize / Close window controls (standard, styled in white on #0F3460)

[BODY — scrollable content area, bg #0D1B2A, 20px padding]

  Render 4 step-cards stacked vertically with 12px gap between them.
  Each step-card: bg #16213E, border 1px #2A3A5C, border-radius 10px

  ── STEP 1: Select Master Excel File ──
  Section label: "STEP 1" in #00B4D8, Inter SemiBold 10px, uppercase.
                 Then " — Select Master Excel File" in #E8E8F0 same size.
  Thin divider line (#2A3A5C) below label.
  Card interior (12px padding):
    - Left side: file path display area, monospace font, truncated with ellipsis,
                 show placeholder "No file selected" in #9090B0 when empty.
                 When a file IS loaded, show path in #E8E8F0 with a small 
                 green file-check icon prefix.
    - Right side: "Browse…" button — bg #0F3460, text #E8E8F0, 
                  hover state bg #1A4A80, 8px border-radius, 
                  10px × 6px padding, Inter SemiBold 12px.
  Below the card: A slim status bar (no background, just text) that shows:
    - Loading state: amber spinner icon + "Loading file…" in #F5A623
    - Success state: green check + "Loaded — 388,957 records · 22 projects · 3 months" in #06D6A0
    - Error state: red X + error message in #E94560

  ── STEP 2: Select Project ──
  Section label: same style as Step 1.
  Card interior:
    - Label "Project:" in #9090B0, 11px
    - Custom styled dropdown (NOT native select):
        Width: 320px, height: 38px
        bg: #0F3460, border: 1px #2A3A5C, radius: 6px
        Selected value: Inter Bold 13px, #E8E8F0
        Dropdown arrow: custom chevron icon, #00B4D8
        Open state: shows floating list below with bg #16213E, 
                    each option 36px tall, hover bg #0F3460,
                    selected option has left border 3px #E94560 + text #E8E8F0
        Show 6 project options visible with scrollbar if more exist.
        Include a search/filter input at top of dropdown list.

  ── STEP 3: Select Month Range ──
  Section label: same style.
  Card interior (single row):
    - "From:" label in #9090B0 11px
    - From dropdown: same style as project dropdown, width 140px
    - Arrow icon "→" in #9090B0 between the two dropdowns
    - "To:" label in #9090B0 11px  
    - To dropdown: same style, width 140px
    - Validation badge on the right:
        3 months selected → pill badge, bg #06D6A0 at 15% opacity, 
                            text "✔ 3 months" in #06D6A0, 11px, radius 20px
        Wrong count → amber pill "⚠ 2 months — need 3" in #F5A623
        Not yet selected → muted "— select months" in #9090B0

  ── STEP 4: Output Folder ──
  Section label: same style.
  Card interior:
    - Left: folder icon (#00B4D8) + folder path in JetBrains Mono 11px, #9090B0, truncated
    - Right: "Change…" button — same style as Browse button

[BOTTOM SECTION — outside cards, 16px top margin]

  Primary CTA Button — "🚀 Generate Dashboard PDF"
    Full width (fills body minus 40px total horizontal padding)
    Height: 52px
    bg: #E94560
    Hover: #C0304A with slight scale transform 1.01
    Active/pressed: #A02040
    Text: Inter Bold 15px, white, centered
    Left icon: small rocket or document-chart icon, 18×18, white
    Border-radius: 10px
    Disabled state: bg #3A2535, text #7A5060, cursor not-allowed

  Progress/status bar below button (hidden by default, shown during generation):
    Thin 4px progress bar full-width, animated gradient 
    from #E94560 to #00B4D8, sliding right.
    Below it: "⏳ Building dashboard for APEL (Nov 2025 – Jan 2026)…" 
    in #9090B0, 11px, centered.

[FOOTER — 4px bar at very bottom, bg #E94560]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STATES TO DESIGN (create as separate frames/variants)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Empty/Initial State     — App just opened, no file loaded
2. File Loaded State       — File selected, dropdowns populated
3. Dropdown Open State     — Project dropdown expanded with search
4. Valid Selection State   — All 4 steps complete, CTA enabled
5. Generating State        — Progress bar animating, button disabled
6. Success State           — Status shows green success with file path
7. Error State             — Red error message shown under Step 1

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
MICRO-INTERACTIONS & DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- Step cards should have a subtle LEFT BORDER ACCENT (3px) that 
  lights up in #00B4D8 when that step is "active" or completed.
  Incomplete steps: left border #2A3A5C (invisible).
  Completed steps: left border #06D6A0.

- Step number indicators: small circular badges left of each step label.
  Incomplete: outline circle with step number in #9090B0.
  Active: filled #00B4D8 with white number.
  Complete: filled #06D6A0 with white checkmark icon.

- File path field: on hover shows a tooltip with the full untruncated path.

- Generate button: when all steps are complete, add a very subtle 
  pulsing glow animation (box-shadow #E94560 at 40% opacity, 0 0 16px).

- Dropdown search input inside the project list: 
  magnifier icon left, clear (×) icon right, 
  bg #0D1B2A, border #2A3A5C, placeholder "Search projects…"

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
COMPONENT STRUCTURE (for Figma organization)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create these as reusable Figma components:
- StepCard (props: stepNumber, title, isComplete, isActive)
- CustomDropdown (props: value, isOpen, options[ ])
- FilePathField (props: path, state: empty|loaded|error)
- StatusBadge (props: type: success|warning|error|info, message)
- CTAButton (props: state: default|hover|disabled|loading)
- ProgressBar (props: isVisible, progress%)
- MonthRangePicker (props: fromMonth, toMonth, validationState)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
INSPIRATION REFERENCES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- Linear app (dark UI, clean spacing, step flows)
- Vercel dashboard (monospace data, status indicators)  
- Raycast (launcher-style compact UI with powerful interactions)
- Stripe Dashboard (form validation patterns, status colors)