# Recreate the architects’ process manually

Source: Process Mapping.xlsx. Use this as a transcription guide; it does not import, create or complete work automatically.

## Setup

1. Create individual test accounts for Bruce, Jackson, Adelin, Benoit, Albert, Aime, Jules, Christo and Thomas; verify each email.
2. Create a workspace, enable people discovery under Workspace settings → General, and create a project starting 2026-10-05.
3. Keep source IDs in descriptions so identical titles remain distinguishable. The application’s Stage column is workflow status, not the workbook’s architectural stage.
4. For each activity below, enter its title and context, select the responsible individual(s), set its positive duration, add each checklist through Add checklist, then add supported predecessor links with the exact relationship and lag. Record unsupported links explicitly; do not replace gates or milestones with positive-duration tasks.
5. Save, review assignment offers in Inbox, and accept from the responsible account. Offers do not confer execution authority until accepted.
6. Check Information → Mindmap and Dashboard → Project timeline after each stage. Do not mark test definitions complete merely to reproduce the process.

## Mapping limitations

- Source stage/workstream hierarchy has no direct independent grouping field in the current task form. Preserve these IDs and titles in task descriptions; a flat transcription does not prove equivalent hierarchy.
- Original zero durations are preserved below. Current backend rejects zero; leave these records unresolved rather than replacing them with one-day activities.
- Source checklist durations are unspecified; the app schedules them with a default duration. Compare the resulting schedule before claiming equivalence.
- Source scope choices are Final BOQ = In scope, early cost estimate = Yes, visuals = Yes. There is no verified equivalent process-level scope switch.
- This guide is repeatable manual input, not a tested clone/template feature. Re-enter definitions into a new project; do not copy completion or review history.

- Dependency coverage: 139 original links, of which 106 are representable (93 task→task and 13 checklist→checklist). The other 33 involve gates/milestones or mixed task/checklist kinds; see the [test report](process-mapping-2026-12-06.md) for the breakdown.
- One checklist supports one branched child task; the source’s three room visualization children cannot preserve the exact branch graph.

## Assignment and review test procedure

Use synthetic accounts and clearly label test submissions. Each selected assignee must accept their offer before execution. The current owning reportee reviews submissions and is the only person who can reopen accepted work. To test a handoff, the current reportee must transfer responsibility to the next active project member; the outgoing reviewer cannot perform the next transfer after losing management authority. A successful handoff may remove their own task access and return them to the project list.

Nine-account QA reused one existing enquiry checklist, preserved its history, and restored Bruce as reportee and the leaf to Done. Jackson and Jules were explicit extra QA collaborators on that task; these extra offers do not come from workbook ownership. See the [test report](process-mapping-2026-12-06.md) for exact coverage and unresolved source-model limits.

For the later user-approved QA expansion, Benoit accepted the seven visualization tasks (29 source checklist items), and Jules accepted the two QS tasks (12 source checklist items). These are synthetic test mappings, not evidence of the architects’ actual team membership. The five empty tasks each received one explicit additional `QA.<sourceTask>.VERIFY` checklist through Add work → Checklist item: S07.ARC.4, S08.BIM.5, S09.LEAD.5, S10.DOC.4 and S10.DOC.5. Keep these five additions separate from the 477 source definitions below. All 482 items and 76 tasks completed the synthetic review workflow; do not add these QA items when recreating only the original workbook.

For navigation at this size, use Dashboard → Project timeline → Collapse all to see the 76 task envelopes, then expand the required task. Collapse remains effective when loading more scheduled work. Load all pages before relying on full dates or search coverage. Existing Filters searches scheduled tasks/checklists and their ancestors. Information → Mindmap supports collapsed-branch search, Expand all, layout changes and Fit to view. A full expanded Mindmap has 559 nodes in the QA-expanded fixture; source fidelity limits still apply.

## Source definitions

## S01 — Business development & enquiry

### S01.LEAD — Lead architect lane

#### S01.LEAD.1 — Register enquiry

Type: Task. Owner: Bruce. Parent: S01.LEAD.

Duration: 1 days. Lag: 0 days. Predecessors: None.

- [ ] Record client, contact, enquiry source and date (`S01.LEAD.1.01`)
- [ ] Record project location and plot reference (`S01.LEAD.1.02`)
- [ ] Record client's initial description (`S01.LEAD.1.03`)
- [ ] File received sketches, surveys and photos (`S01.LEAD.1.04`)
- [ ] Create opportunity folder and communication log (`S01.LEAD.1.05`)

#### S01.LEAD.2 — Hold initial client conversation

Type: Task. Owner: Bruce. Parent: S01.LEAD.

Duration: 1 days. Lag: 0 days. Predecessors: S01.LEAD.1 (FS).

- [ ] Understand reason for the project (`S01.LEAD.2.01`)
- [ ] Identify project type, scale and intended use (`S01.LEAD.2.02`)
- [ ] Ask what exists: land, drawings, consultants (`S01.LEAD.2.03`)
- [ ] Confirm expectations and desired outcome (`S01.LEAD.2.04`)
- [ ] Note target start and completion dates (`S01.LEAD.2.05`)
- [ ] Log open questions and missing information (`S01.LEAD.2.06`)

#### S01.LEAD.3 — Qualify the opportunity

Type: Task. Owner: Bruce. Parent: S01.LEAD.

Duration: 1 days. Lag: 0 days. Predecessors: S01.LEAD.2 (FS).

- [ ] Check fit with firm services and capacity (`S01.LEAD.3.01`)
- [ ] Assess scale, complexity and resource needs (`S01.LEAD.3.02`)
- [ ] Identify external specialists needed (`S01.LEAD.3.03`)
- [ ] Check location, access and logistics (`S01.LEAD.3.04`)
- [ ] Flag risks and unrealistic expectations (`S01.LEAD.3.05`)
- [ ] Decide: proceed, request information or decline (`S01.LEAD.3.06`)

#### S01.LEAD.4 — Follow up with client

Type: Task. Owner: Bruce. Parent: S01.LEAD.

Duration: 1 days. Lag: 0 days. Predecessors: S01.LEAD.3 (FS).

- [ ] Send record of initial understanding (`S01.LEAD.4.01`)
- [ ] Request missing project and site information (`S01.LEAD.4.02`)
- [ ] Confirm client representative and approver (`S01.LEAD.4.03`)
- [ ] Agree next meeting or site visit (`S01.LEAD.4.04`)
- [ ] Log commitments and actions (`S01.LEAD.4.05`)

## S02 — Client discovery & briefing

### S02.LEAD — Lead architect lane

#### S02.LEAD.1 — Run client briefing meeting

Type: Task. Owner: Bruce. Parent: S02.LEAD.

Duration: 1 days. Lag: 2 days. Predecessors: S01.LEAD.4 (FS).

- [ ] Confirm vision, objectives and users (`S02.LEAD.1.01`)
- [ ] Identify functions, spaces and capacity (`S02.LEAD.1.02`)
- [ ] Discuss style, character and references (`S02.LEAD.1.03`)
- [ ] Capture circulation, privacy and accessibility needs (`S02.LEAD.1.04`)
- [ ] Discuss interior, exterior and landscape needs (`S02.LEAD.1.05`)
- [ ] Capture sustainability and comfort expectations (`S02.LEAD.1.06`)
- [ ] Record priorities and non-negotiables (`S02.LEAD.1.07`)
- [ ] Send Jackson the provisional brief; replace it with the approved revision after G1 (`S02.LEAD.1.07A`)
- [ ] Identify decision-makers and approval route (`S02.LEAD.1.08`)

#### S02.LEAD.2 — Define scope requirements

Type: Task. Owner: Bruce. Parent: S02.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S02.LEAD.1 (FS).

- [ ] Identify architectural requirements (`S02.LEAD.2.01`)
- [ ] Identify interior design requirements (`S02.LEAD.2.02`)
- [ ] Identify structural requirements (`S02.LEAD.2.03`)
- [ ] Identify MEP requirements (`S02.LEAD.2.04`)
- [ ] Identify landscape, civil, fire, acoustic or lighting needs (`S02.LEAD.2.05`)
- [ ] Clarify visualization, BIM and BOQ services (`S02.LEAD.2.06`)
- [ ] Record exclusions and separately appointed services (`S02.LEAD.2.07`)

#### S02.LEAD.3 — Capture constraints and parameters

Type: Task. Owner: Bruce. Parent: S02.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S02.LEAD.1 (FS).

- [ ] Record site dimensions, boundaries and access (`S02.LEAD.3.01`)
- [ ] Record budget range and funding limits (`S02.LEAD.3.02`)
- [ ] Record target programme and milestones (`S02.LEAD.3.03`)
- [ ] Identify known regulatory requirements (`S02.LEAD.3.04`)
- [ ] Identify existing structures, utilities and easements (`S02.LEAD.3.05`)
- [ ] List client-supplied vs missing information (`S02.LEAD.3.06`)
- [ ] Log assumptions to verify (`S02.LEAD.3.07`)

#### S02.LEAD.4 — Prepare and validate the brief

Type: Task. Owner: Bruce. Parent: S02.LEAD.

Duration: 3 days. Lag: 0 days. Predecessors: S02.LEAD.2 (FS), S02.LEAD.3 (FS).

- [ ] Compile space schedule (`S02.LEAD.4.01`)
- [ ] Compile requirements and performance expectations (`S02.LEAD.4.02`)
- [ ] Open brief issue register (`S02.LEAD.4.03`)
- [ ] Review brief with client (`S02.LEAD.4.04`)
- [ ] Obtain written brief approval (`S02.LEAD.4.05`)
- [ ] Control later changes as brief revisions (`S02.LEAD.4.06`)

#### S02.LEAD.G1 — G1 Brief approval

Type: Gate. Owner: Client + Bruce. Parent: S02.LEAD.

Duration: 0 days. Lag: 0 days. Predecessors: S02.LEAD.4 (FS).

## S03 — Due diligence & feasibility

### S03.LEAD — Lead architect lane

#### S03.LEAD.1 — Collect and review existing information

Type: Task. Owner: Bruce. Parent: S03.LEAD.

Duration: 3 days. Lag: 0 days. Predecessors: S02.LEAD.G1 (FS).

- [ ] Collect title / ownership information (`S03.LEAD.1.01`)
- [ ] Collect cadastral and topographic surveys (`S03.LEAD.1.02`)
- [ ] Collect geotechnical report (`S03.LEAD.1.03`)
- [ ] Collect existing drawings (renovation projects) (`S03.LEAD.1.04`)
- [ ] Collect utility and infrastructure records (`S03.LEAD.1.05`)
- [ ] Review planning and zoning information (`S03.LEAD.1.06`)
- [ ] Build information register (source, date, reliability, gaps) (`S03.LEAD.1.07`)

#### S03.LEAD.2 — Survey the site

Type: Task. Owner: Bruce. Parent: S03.LEAD.

Duration: 2 days. Lag: 1 days. Predecessors: S03.LEAD.1 (FS).

- [ ] Arrange access and confirm survey scope (`S03.LEAD.2.01`)
- [ ] Photograph boundaries, access and surroundings (`S03.LEAD.2.02`)
- [ ] Record levels, slopes and drainage (`S03.LEAD.2.03`)
- [ ] Note neighbours, roads, views and noise (`S03.LEAD.2.04`)
- [ ] Note vegetation, trees and water features (`S03.LEAD.2.05`)
- [ ] Observe sun path and wind exposure (`S03.LEAD.2.06`)
- [ ] Note visible services and hazards (`S03.LEAD.2.07`)
- [ ] Log discrepancies for formal survey (`S03.LEAD.2.08`)

#### S03.LEAD.3 — Analyse site and context

Type: Task. Owner: Bruce. Parent: S03.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S03.LEAD.2 (FF).

- [ ] Prepare location and context plan (`S03.LEAD.3.01`)
- [ ] Analyse orientation and shading (`S03.LEAD.3.02`)
- [ ] Analyse views, privacy and overlooking (`S03.LEAD.3.03`)
- [ ] Analyse pedestrian, vehicle and service access (`S03.LEAD.3.04`)
- [ ] Analyse topography, drainage and retaining implications (`S03.LEAD.3.05`)
- [ ] Analyse neighbouring heights, setbacks and character (`S03.LEAD.3.06`)
- [ ] Identify passive design opportunities (`S03.LEAD.3.07`)
- [ ] Write constraints and opportunities summary (`S03.LEAD.3.08`)

#### S03.LEAD.4 — Do regulatory and technical due diligence

Type: Task. Owner: Bruce. Parent: S03.LEAD.

Duration: 5 days. Lag: 0 days. Predecessors: S03.LEAD.1 (SS).

- [ ] Identify planning and building regulations (`S03.LEAD.4.01`)
- [ ] Check zoning, use, setbacks, height and coverage (`S03.LEAD.4.02`)
- [ ] Identify accessibility, fire and life-safety issues (`S03.LEAD.4.03`)
- [ ] Identify environmental or statutory approvals (`S03.LEAD.4.04`)
- [ ] Identify early structural, geotechnical and MEP constraints (`S03.LEAD.4.05`)
- [ ] Identify specialist studies or authority consultations (`S03.LEAD.4.06`)
- [ ] Log items needing professional or authority confirmation (`S03.LEAD.4.07`)

#### S03.LEAD.5 — Assess feasibility

Type: Task. Owner: Bruce. Parent: S03.LEAD.

Duration: 3 days. Lag: 0 days. Predecessors: S03.LEAD.3 (FS), S03.LEAD.4 (FS).

- [ ] Test buildable area and massing (`S03.LEAD.5.01`)
- [ ] Test space schedule against site capacity (`S03.LEAD.5.02`)
- [ ] Identify likely construction system (`S03.LEAD.5.03`)
- [ ] Prepare preliminary area calculations (`S03.LEAD.5.04`)
- [ ] Identify cost drivers and budget risks (`S03.LEAD.5.05`)
- [ ] Identify programme risks and information dependencies (`S03.LEAD.5.06`)
- [ ] Write findings, options and recommendations (`S03.LEAD.5.07`)
- [ ] Review with client and agree whether to proceed (`S03.LEAD.5.08`)

#### S03.LEAD.G2 — G2 Feasibility decision

Type: Gate. Owner: Client + Bruce. Parent: S03.LEAD.

Duration: 0 days. Lag: 0 days. Predecessors: S03.LEAD.5 (FS).

## S04 — Concept: 2D floor plans, client review, then 3D

### S04.LEAD — Lead architect lane

#### S04.LEAD.1 — Establish design strategy

Type: Task. Owner: Bruce. Parent: S04.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S03.LEAD.G2 (FS).

- [ ] Translate brief into objectives and success criteria (`S04.LEAD.1.01`)
- [ ] Define concept narrative (`S04.LEAD.1.02`)
- [ ] Define zoning and spatial organization (`S04.LEAD.1.03`)
- [ ] Set orientation and circulation strategy in plan (`S04.LEAD.1.04`)
- [ ] Identify passive and sustainability opportunities (`S04.LEAD.1.05`)
- [ ] Set character and material direction (`S04.LEAD.1.06`)
- [ ] Agree evaluation criteria with lead architect (`S04.LEAD.1.07`)

#### S04.LEAD.2 — Develop 2D floor-plan options

Type: Task. Owner: Bruce. Parent: S04.LEAD.

Duration: 7 days. Lag: 0 days. Predecessors: S04.LEAD.1 (FS).

- [ ] Prepare site planning and placement options (`S04.LEAD.2.01`)
- [ ] Sketch footprint and building-form options in 2D (`S04.LEAD.2.02`)
- [ ] Draft 2D floor plans from the approved brief revision (`S04.LEAD.2.03`)
- [ ] Test circulation and functional relationships (`S04.LEAD.2.04`)
- [ ] Test façade and roof constraints in plan (`S04.LEAD.2.05`)
- [ ] Compare options against brief, site, regulations and budget (`S04.LEAD.2.06`)
- [ ] Document pros, cons and open questions (`S04.LEAD.2.07`)

#### S04.LEAD.3 — Review 2D plans internally and with the client

Type: Task. Owner: Bruce. Parent: S04.LEAD.

Duration: 3 days. Lag: 0 days. Predecessors: S04.LEAD.2 (FF).

- [ ] Check brief compliance (`S04.LEAD.3.01`)
- [ ] Check function and circulation (`S04.LEAD.3.02`)
- [ ] Check site response and environmental performance (`S04.LEAD.3.03`)
- [ ] Check preliminary structural feasibility (`S04.LEAD.3.04`)
- [ ] Check preliminary MEP space needs (`S04.LEAD.3.05`)
- [ ] Check areas and budget alignment (`S04.LEAD.3.06`)
- [ ] Log issues and assign actions (`S04.LEAD.3.07`)
- [ ] Review floor-plan logic with the client and record the agreed direction (`S04.LEAD.3.08`)

#### S04.LEAD.4 — Develop 3D massing and the reference model

Type: Task. Owner: Bruce. Parent: S04.LEAD.

Duration: 5 days. Lag: 0 days. Predecessors: S04.LEAD.3 (FS).

- [ ] Use the client-reviewed 2D plans as the model basis (`S04.LEAD.4.01`)
- [ ] Develop elevations and facade composition (`S04.LEAD.4.02`)
- [ ] Develop sections and level relationships (`S04.LEAD.4.03`)
- [ ] Develop 3D massing from the reviewed 2D plans (`S04.LEAD.4.04`)
- [ ] Develop roof, openings and external elements (`S04.LEAD.4.05`)
- [ ] Set interior direction (`S04.LEAD.4.06`)
- [ ] Coordinate structural grid and major structural logic (`S04.LEAD.4.07`)
- [ ] Reserve MEP shafts, plant and service zones (`S04.LEAD.4.08`)
- [ ] Check the reference model against the reviewed 2D plans (`S04.LEAD.4.08A`)
- [ ] Develop the preliminary structural setup for the superstructure (`S04.LEAD.4.08B`)
- [ ] Prepare area schedule and key parameters (`S04.LEAD.4.09`)
- [ ] Update BIM reference model (`S04.LEAD.4.10`)

#### S04.LEAD.5 — Present the 3D concept to the client

Type: Task. Owner: Bruce. Parent: S04.LEAD.

Duration: 1 days. Lag: 1 days. Predecessors: S04.LEAD.4 (FS).

- [ ] Prepare site analysis and concept narrative (`S04.LEAD.5.01`)
- [ ] Prepare plans, elevations, sections and 3D views (`S04.LEAD.5.02`)
- [ ] Prepare area schedule and assumptions (`S04.LEAD.5.03`)
- [ ] Explain responses to the brief (`S04.LEAD.5.04`)
- [ ] List client decisions needed (`S04.LEAD.5.05`)
- [ ] Run internal presentation check (`S04.LEAD.5.06`)
- [ ] Present to client and record comments (`S04.LEAD.5.07`)

#### S04.LEAD.6 — Revise and confirm concept

Type: Task. Owner: Bruce. Parent: S04.LEAD.

Duration: 4 days. Lag: 0 days. Predecessors: S04.LEAD.5 (FS).

- [ ] Log client comments (`S04.LEAD.6.01`)
- [ ] Classify: clarification, correction, preference or scope change (`S04.LEAD.6.02`)
- [ ] Assess design, cost, programme and consultant impacts (`S04.LEAD.6.03`)
- [ ] Revise drawings and model (`S04.LEAD.6.04`)
- [ ] Recheck brief, site response and feasibility (`S04.LEAD.6.05`)
- [ ] Lead architect review (`S04.LEAD.6.06`)
- [ ] Present revised concept (`S04.LEAD.6.07`)
- [ ] Obtain client confirmation of direction (`S04.LEAD.6.08`)

#### S04.LEAD.G3 — G3 Concept selection

Type: Gate. Owner: Client + Bruce. Parent: S04.LEAD.

Duration: 0 days. Lag: 0 days. Predecessors: S04.LEAD.6 (FS).

## S05 — Proposal development & appointment

### S05.LEAD — Lead architect lane

#### S05.LEAD.1 — Define scope of services

Type: Task. Owner: Bruce. Parent: S05.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S04.LEAD.G3 (FS).

- [ ] List architectural services and design stages (`S05.LEAD.1.01`)
- [ ] List interior design services (`S05.LEAD.1.02`)
- [ ] List structural engineering services (`S05.LEAD.1.03`)
- [ ] List MEP services (`S05.LEAD.1.04`)
- [ ] Define BIM and model-exchange expectations (`S05.LEAD.1.05`)
- [ ] Define visualization, schedule, specification and BOQ deliverables (`S05.LEAD.1.06`)
- [ ] List exclusions, optional and third-party services (`S05.LEAD.1.07`)
- [ ] Define client responsibilities and inputs (`S05.LEAD.1.08`)

#### S05.LEAD.2 — Define deliverables and acceptance criteria

Type: Task. Owner: Bruce. Parent: S05.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S05.LEAD.1 (FS).

- [ ] Build deliverables register by discipline and stage (`S05.LEAD.2.01`)
- [ ] Define formats and level of detail (`S05.LEAD.2.02`)
- [ ] Define number of review rounds (`S05.LEAD.2.03`)
- [ ] Define what counts as client approval (`S05.LEAD.2.04`)
- [ ] Define submission and handover requirements (`S05.LEAD.2.05`)
- [ ] Require every deliverable model to include schedules or quantities for its scope (`S05.LEAD.2.05A`)
- [ ] Define statutory submission responsibilities (`S05.LEAD.2.06`)

#### S05.LEAD.3 — Plan programme and resources

Type: Task. Owner: Bruce. Parent: S05.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S05.LEAD.2 (FS).

- [ ] Break scope into work packages and milestones (`S05.LEAD.3.01`)
- [ ] Estimate durations and resources (`S05.LEAD.3.02`)
- [ ] Identify dependencies and client decisions (`S05.LEAD.3.03`)
- [ ] Allow time for internal review and coordination (`S05.LEAD.3.04`)
- [ ] Allow time for client review and revisions (`S05.LEAD.3.05`)
- [ ] Set critical milestones and assumptions (`S05.LEAD.3.06`)
- [ ] Prepare proposed programme (`S05.LEAD.3.07`)

#### S05.LEAD.4 — Prepare fee and commercial terms

Type: Task. Owner: Bruce. Parent: S05.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S05.LEAD.3 (FS).

- [ ] Estimate effort and specialist input (`S05.LEAD.4.01`)
- [ ] Prepare fee breakdown (`S05.LEAD.4.02`)
- [ ] Set payment milestones (`S05.LEAD.4.03`)
- [ ] Define reimbursables, taxes and third-party costs (`S05.LEAD.4.04`)
- [ ] Define variation procedure (`S05.LEAD.4.05`)
- [ ] Set validity and payment conditions (`S05.LEAD.4.06`)
- [ ] Run internal commercial review (`S05.LEAD.4.07`)

#### S05.LEAD.5 — Compile and issue proposal

Type: Task. Owner: Bruce. Parent: S05.LEAD.

Duration: 1 days. Lag: 0 days. Predecessors: S05.LEAD.4 (FS).

- [ ] Compile understanding and design approach (`S05.LEAD.5.01`)
- [ ] Include scope, deliverables, exclusions and assumptions (`S05.LEAD.5.02`)
- [ ] Include programme, fees and payment terms (`S05.LEAD.5.03`)
- [ ] Include roles and client inputs (`S05.LEAD.5.04`)
- [ ] Check consistency and calculations (`S05.LEAD.5.05`)
- [ ] Obtain internal approval (`S05.LEAD.5.06`)
- [ ] Issue proposal and record revision (`S05.LEAD.5.07`)

#### S05.LEAD.6 — Review, negotiate and appoint

Type: Task. Owner: Bruce. Parent: S05.LEAD.

Duration: 5 days. Lag: 0 days. Predecessors: S05.LEAD.5 (FS).

- [ ] Log client questions and amendments (`S05.LEAD.6.01`)
- [ ] Assess scope, fee and programme changes (`S05.LEAD.6.02`)
- [ ] Issue revised proposal (`S05.LEAD.6.03`)
- [ ] Confirm scope, deliverables, fee and programme (`S05.LEAD.6.04`)
- [ ] Agree contract terms (`S05.LEAD.6.05`)
- [ ] Obtain client acceptance and signatures (`S05.LEAD.6.06`)
- [ ] Record project as appointed (`S05.LEAD.6.07`)

#### S05.LEAD.G4 — G4 Proposal / appointment acceptance

Type: Gate. Owner: Client + Bruce. Parent: S05.LEAD.

Duration: 0 days. Lag: 0 days. Predecessors: S05.LEAD.6 (FS).

## S06 — Reference model finalization & handover

### S06.LEAD — Lead architect lane

#### S06.LEAD.1 — Finalize the reference model

Type: Task. Owner: Bruce. Parent: S06.LEAD.

Duration: 5 days. Lag: 0 days. Predecessors: S05.LEAD.G4 (FS).

- [ ] Confirm concept comments are closed or carried forward (`S06.LEAD.1.01`)
- [ ] Confirm no unapproved scope changes remain (`S06.LEAD.1.02`)
- [ ] Verify model matches approved concept and scope (`S06.LEAD.1.03`)
- [ ] Check levels, grids, dimensions and geometry (`S06.LEAD.1.04`)
- [ ] Check room names, areas and organization (`S06.LEAD.1.05`)
- [ ] Check openings, stairs, roof and major elements (`S06.LEAD.1.06`)
- [ ] Check coordinates, units and naming conventions (`S06.LEAD.1.07`)
- [ ] Remove or flag superseded options and placeholders (`S06.LEAD.1.08`)
- [ ] Record limitations and assumptions (`S06.LEAD.1.09`)
- [ ] Run lead architect / internal QA review (`S06.LEAD.1.10`)

#### S06.LEAD.2 — Obtain client approval of reference model

Type: Task. Owner: Bruce. Parent: S06.LEAD.

Duration: 4 days. Lag: 0 days. Predecessors: S06.LEAD.1 (FS).

- [ ] Prepare approval issue (`S06.LEAD.2.01`)
- [ ] Explain what is fixed vs still open to technical development (`S06.LEAD.2.02`)
- [ ] Record client comments and decisions (`S06.LEAD.2.03`)
- [ ] Obtain written approval (`S06.LEAD.2.04`)
- [ ] Record approval date, model revision and evidence (`S06.LEAD.2.05`)

#### S06.LEAD.G5 — G5 Reference model approval

Type: Gate. Owner: Client + Bruce. Parent: S06.LEAD.

Duration: 0 days. Lag: 0 days. Predecessors: S06.LEAD.2 (FS).

#### S06.LEAD.3 — Prepare departmental handover

Type: Task. Owner: Bruce. Parent: S06.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S06.LEAD.1 (FF).

- [ ] Prepare reference model for sharing (`S06.LEAD.3.01`)
- [ ] Prepare brief and approved scope (`S06.LEAD.3.02`)
- [ ] Prepare site information and constraints (`S06.LEAD.3.03`)
- [ ] Prepare design criteria and assumptions (`S06.LEAD.3.04`)
- [ ] Prepare deliverables register and programme (`S06.LEAD.3.05`)
- [ ] Identify interfaces and information needed from each department (`S06.LEAD.3.06`)
- [ ] Record model version and issue status (`S06.LEAD.3.07`)
- [ ] Appoint Adelin as model coordinator (`S06.LEAD.3.07A`)
- [ ] Assign department leads (`S06.LEAD.3.08`)

#### S06.LEAD.4 — Issue model to departments

Type: Task. Owner: Bruce. Parent: S06.LEAD.

Duration: 1 days. Lag: 0 days. Predecessors: S06.LEAD.G5 (FS), S06.LEAD.3 (FS).

- [ ] Issue to architecture detail team (`S06.LEAD.4.01`)
- [ ] Issue to structural team (`S06.LEAD.4.02`)
- [ ] Issue to MEP team (`S06.LEAD.4.03`)
- [ ] Confirm receipt and file access (`S06.LEAD.4.04`)
- [ ] Hold kickoff and coordination meeting (`S06.LEAD.4.05`)
- [ ] Confirm review and model-exchange procedure (`S06.LEAD.4.06`)
- [ ] Log department questions and requests (`S06.LEAD.4.07`)

## S07 — Detailed design (parallel departments)

### S07.ARC — Architecture lane

#### S07.ARC.4 — Issue early architectural interface baseline: revision, grids, levels, cores, shafts and major openings

Type: Task. Owner: Adelin. Parent: S07.ARC.

Duration: 2 days. Lag: 0 days. Predecessors: S06.LEAD.4 (FS).

#### S07.ARC.1 — Develop interior design

Type: Task. Owner: Adelin + Benoit. Parent: S07.ARC.

Duration: 12 days. Lag: 0 days. Predecessors: S06.LEAD.4 (FS).

- [ ] Review reference model, room functions and client needs (`S07.ARC.1.01`)
- [ ] Log outstanding interior decisions (`S07.ARC.1.02`)
- [ ] Set interior direction and material palette (`S07.ARC.1.03`)
- [ ] Develop furniture layouts and clearances (`S07.ARC.1.04`)
- [ ] Develop reflected ceiling plans and lighting positions (`S07.ARC.1.05`)
- [ ] Define finishes and tile layouts (`S07.ARC.1.06`)
- [ ] Develop built-in cabinetry: kitchen, wardrobe, bathroom (`S07.ARC.1.07`)
- [ ] Develop interior elevations, joinery and special features (`S07.ARC.1.08`)
- [ ] Coordinate doors, hardware and accessories (`S07.ARC.1.09`)
- [ ] Lead architectural detailing of interior walling, openings and open spaces (`S07.ARC.1.09A`)
- [ ] Set interior partition build-ups, materials and thicknesses; detail junctions and coordinate structure and service routes (`S07.ARC.1.09A1`)
- [ ] Finalize interior door types, sizes, frame fixings, swings and clearances; coordinate adjacent finishes (`S07.ARC.1.09A2`)
- [ ] Detail open-space floors, walls and ceilings; specify materials, levels, junctions and transitions (`S07.ARC.1.09A3`)
- [ ] Lay out open-space lighting, switches and sockets; coordinate with ceilings, furniture and circulation (`S07.ARC.1.09A4`)
- [ ] Detail enclosed-space finishes, custom furniture, plumbing fixtures and lighting fixtures (`S07.ARC.1.09B`)
- [ ] Split Adelin’s model files by floor (`S07.ARC.1.09C`)
- [ ] Split Benoit’s model files by enclosed space (`S07.ARC.1.09D`)
- [ ] Prepare material schedules, specs and procurement lists (`S07.ARC.1.10`)
- [ ] Export interior model for visualization (Datasmith) (`S07.ARC.1.11`)
- [ ] Run internal review and issue for coordination (`S07.ARC.1.12`)

#### S07.ARC.1.05A — Release the first room or floor interior model reference to MEP

Type: Milestone. Owner: Adelin + Benoit. Parent: S07.ARC.1.

Duration: 0 days. Lag: 3 days. Predecessors: S07.ARC.1 (SS).

#### S07.ARC.2 — Develop exterior design

Type: Task. Owner: Adelin. Parent: S07.ARC.

Duration: 10 days. Lag: 0 days. Predecessors: S06.LEAD.4 (FS).

- [ ] Review exterior reference model and direction (`S07.ARC.2.01`)
- [ ] Develop facade elevations and elements (`S07.ARC.2.02`)
- [ ] Develop facade finishes and material junctions; coordinate wall build-up and waterproofing (`S07.ARC.2.03`)
- [ ] Develop door and window schedules and specs (`S07.ARC.2.04`)
- [ ] Detail exterior opening sizes, frames, sills, lintels, heads and waterproofing; coordinate cladding (`S07.ARC.2.05`)
- [ ] Develop roof layout, waterproofing and rainwater drainage (`S07.ARC.2.06`)
- [ ] Develop thin-slab roof construction logic and coordinate slab thickness with Albert (`S07.ARC.2.06A`)
- [ ] Detail slab-to-parapet connections, coping, overhangs and roof edges; issue roof construction details (`S07.ARC.2.06B`)
- [ ] Develop balconies, terraces, external stairs, ramps and entrances (`S07.ARC.2.07`)
- [ ] Coordinate landscape and site interfaces (`S07.ARC.2.08`)
- [ ] Specify exterior wall build-ups: block sizes, mortar, finishes, insulation and damp-proofing as applicable (`S07.ARC.2.08A`)
- [ ] Detail exterior wall connections to columns, beams, slabs and parapets; prepare typical sections (`S07.ARC.2.08B`)
- [ ] Detail stone cladding, Ruliba clay brick cladding and plaster build-up, fixings and transitions (`S07.ARC.2.08C`)
- [ ] Prepare exterior material schedules and procurement lists (`S07.ARC.2.09`)
- [ ] Export exterior model for visualization (Datasmith) (`S07.ARC.2.10`)
- [ ] Run internal review and issue for coordination (`S07.ARC.2.11`)

#### S07.ARC.3 — Control architectural model and documentation

Type: Task. Owner: Adelin + Jackson. Parent: S07.ARC.

Duration: 4 days. Lag: 0 days. Predecessors: S07.ARC.1 (FF), S07.ARC.2 (FF).

- [ ] Maintain naming, levels, grids and coordinates (`S07.ARC.3.01`)
- [ ] Verify drawings and schedules against model (`S07.ARC.3.02`)
- [ ] Communicate model changes affecting structure or MEP (`S07.ARC.3.03`)
- [ ] Check dimensions, levels, materials and constructability; verify plans, elevations, sections and details (`S07.ARC.3.03A`)
- [ ] Apply approved revisions to the BIM model and drawing package before handover (`S07.ARC.3.03B`)
- [ ] Maintain issue and revision register (`S07.ARC.3.04`)
- [ ] Hand over checked architectural models to Jackson for documentation (`S07.ARC.3.04A`)
- [ ] Prepare package for coordination (`S07.ARC.3.05`)

#### S07.ARC.G6 — G6 Discipline package review: architecture

Type: Gate. Owner: Bruce. Parent: S07.ARC.

Duration: 0 days. Lag: 0 days. Predecessors: S07.ARC.3 (FS), S07.BIM.1 (FS).

### S07.STR — Structure lane

#### S07.STR.1 — Review and prepare structural model

Type: Task. Owner: Albert. Parent: S07.STR.

Duration: 3 days. Lag: 0 days. Predecessors: S06.LEAD.4 (FS).

- [ ] Receive and review architectural reference model (`S07.STR.1.01`)
- [ ] Identify structural elements and design constraints (`S07.STR.1.02`)
- [ ] Review column positions and sizes (`S07.STR.1.03`)
- [ ] Review beam, slab and stair layout (`S07.STR.1.04`)
- [ ] Identify architectural constraints on structure (`S07.STR.1.05`)
- [ ] Review preliminary foundation needs (`S07.STR.1.06`)
- [ ] Prepare structural Revit model (`S07.STR.1.07`)

#### S07.STR.2 — Transfer the structural model from Revit to Robot Structural Analysis

Type: Task. Owner: Albert. Parent: S07.STR.

Duration: 2 days. Lag: 0 days. Predecessors: S07.STR.1 (FS), S07.BIM.1 (FF).

- [ ] Check columns, slabs and beams in the Revit model (`S07.STR.2.01`)
- [ ] Check analytical model: supports, connections, alignment (`S07.STR.2.02`)
- [ ] Transmit columns, slabs and beams to Robot (`S07.STR.2.03`)
- [ ] Verify all transferred elements, sections and materials in Robot (`S07.STR.2.04`)

#### S07.STR.3 — Run structural analysis

Type: Task. Owner: Albert. Parent: S07.STR.

Duration: 5 days. Lag: 0 days. Predecessors: S07.STR.2 (FS).

- [ ] Define load cases (dead, live, other) (`S07.STR.3.01`)
- [ ] Apply wall load distribution to supporting elements (`S07.STR.3.02`)
- [ ] Apply other loads (`S07.STR.3.03`)
- [ ] Run analysis of columns, slabs and beams (`S07.STR.3.04`)
- [ ] Review reactions, deflections, moments and forces (`S07.STR.3.05`)

#### S07.STR.4 — Optimize structure for economy

Type: Task. Owner: Albert. Parent: S07.STR.

Duration: 3 days. Lag: 0 days. Predecessors: S07.STR.3 (FS).

- [ ] Identify over-designed or under-used elements (`S07.STR.4.01`)
- [ ] Optimize sections and dimensions of columns, slabs and beams where possible (`S07.STR.4.02`)
- [ ] Re-run analysis to confirm requirements are met (`S07.STR.4.03`)
- [ ] Update Revit model with final optimized elements (`S07.STR.4.04`)

#### S07.STR.5 — Design and model foundations and underground structure

Type: Task. Owner: Albert. Parent: S07.STR.

Duration: 6 days. Lag: 0 days. Predecessors: S07.STR.4 (FS).

- [ ] Review geotechnical data and design parameters (`S07.STR.5.01`)
- [ ] Select foundation system (`S07.STR.5.02`)
- [ ] Design footings, rafts, piles or other foundations (`S07.STR.5.03`)
- [ ] Design and model basement slabs, walls and other underground structural elements (`S07.STR.5.04`)
- [ ] Coordinate foundation levels with architecture and MEP (`S07.STR.5.05`)
- [ ] Share foundation geometry and structural Revit files for Aime’s civil coordination (`S07.STR.5.05A`)
- [ ] Model underground structural elements with design materials and structural parameters (`S07.STR.5.05B`)
- [ ] Coordinate structural team inputs with Adelin (`S07.STR.5.05C`)
- [ ] Prepare foundation plans, sections and details (`S07.STR.5.06`)

#### S07.STR.6 — Prepare preliminary structural details and documentation for coordination

Type: Task. Owner: Albert. Parent: S07.STR.

Duration: 4 days. Lag: 0 days. Predecessors: S07.STR.5 (FF).

- [ ] Develop reinforcement details (`S07.STR.6.01`)
- [ ] Prepare beam, column and slab schedules (`S07.STR.6.02`)
- [ ] Detail connections and junctions (`S07.STR.6.03`)
- [ ] Detail structural stairs and special elements (`S07.STR.6.04`)
- [ ] Prepare plans, sections and details (`S07.STR.6.05`)
- [ ] Prepare specifications and design notes (`S07.STR.6.06`)
- [ ] Share preliminary structural quantities and schedules for QS (`S07.STR.6.07`)
- [ ] Prepare preformatted structural documentation for Jackson (`S07.STR.6.07A`)
- [ ] Run internal structural review and share the structural Revit model for civil coordination (`S07.STR.6.08`)

#### S07.STR.7 — Model excavation and extract quantities

Type: Task. Owner: Aime. Parent: S07.STR.

Duration: 3 days. Lag: 0 days. Predecessors: S07.STR.5 (FF).

- [ ] Model terrain, building pad and general cut/fill extents in Revit (`S07.STR.7.01`)
- [ ] Model footing trenches using Albert’s shared foundation geometry and adjacent excavation (`S07.STR.7.02`)
- [ ] Extract excavation volumes and quantities from the Revit model (`S07.STR.7.03`)

#### S07.STR.8 — Model retaining walls and backfill

Type: Task. Owner: Aime. Parent: S07.STR.

Duration: 3 days. Lag: 0 days. Predecessors: S07.STR.7 (FS).

- [ ] Select a retaining-wall modelling approach that reflects site construction (`S07.STR.8.01`)
- [ ] Model retaining walls, backfill soil and related civil components in Revit (`S07.STR.8.02`)
- [ ] Extract backfill quantities from the Revit model (`S07.STR.8.03`)

#### S07.STR.9 — Coordinate final civil works with Albert’s structural model

Type: Task. Owner: Aime. Parent: S07.STR.

Duration: 3 days. Lag: 0 days. Predecessors: S07.STR.8 (FS), S07.STR.6 (FS).

- [ ] Link Albert’s issued structural Revit files into the civil model; do not duplicate structural elements (`S07.STR.9.01`)
- [ ] Review underground construction methods, materials and parameters with Albert (`S07.STR.9.02`)
- [ ] Check excavation and underground structural interfaces for clashes; resolve civil coordination issues (`S07.STR.9.03`)

#### S07.STR.10 — Prepare the Excel construction WBS and schedule

Type: Task. Owner: Aime. Parent: S07.STR.

Duration: 4 days. Lag: 0 days. Predecessors: S07.STR.9 (FS).

- [ ] List construction activities in the Excel WBS and schedule the underground works (`S07.STR.10.01`)
- [ ] Link Revit model elements to WBS activities (`S07.STR.10.02`)
- [ ] Review and confirm the construction activity sequence (`S07.STR.10.03`)

#### S07.STR.G6 — G6 Review and issue structural package for coordination only

Type: Gate. Owner: Jules. Parent: S07.STR.

Duration: 0 days. Lag: 0 days. Predecessors: S07.STR.6 (FS), S07.BIM.1 (FS).

### S07.MEP — MEP lane

#### S07.MEP.1 — Prepare MEP model and design criteria

Type: Task. Owner: Christo + Thomas. Parent: S07.MEP.

Duration: 3 days. Lag: 0 days. Predecessors: S06.LEAD.4 (FS).

- [ ] Receive architectural and structural models (`S07.MEP.1.01`)
- [ ] Release MEP layout work only for rooms or floors with a matching first-draft interior model reference. Start released areas without waiting for the full model. Log later releases by area, revision and open assumptions. (`S07.MEP.1.01A`)
- [ ] Review levels, room uses and occupancy (`S07.MEP.1.02`)
- [ ] Identify plant rooms, shafts and risers (`S07.MEP.1.03`)
- [ ] Set design criteria, codes and performance requirements (`S07.MEP.1.04`)
- [ ] Confirm utility connections and capacities (`S07.MEP.1.05`)
- [ ] Set up the MEP Revit model; link first-draft interior references as each area is released (`S07.MEP.1.06`)

#### S07.MEP.2 — Design mechanical systems

Type: Task. Owner: Christo. Parent: S07.MEP.

Duration: 7 days. Lag: 0 days. Predecessors: S07.MEP.1 (FS), S07.ARC.1.05A (FS).

- [ ] Set ventilation and air-quality requirements (`S07.MEP.2.01`)
- [ ] Determine heating / cooling loads (`S07.MEP.2.02`)
- [ ] Develop ventilation and air-conditioning layouts (`S07.MEP.2.03`)
- [ ] Select equipment and locations (`S07.MEP.2.04`)
- [ ] Develop duct and pipe routes (`S07.MEP.2.05`)
- [ ] Coordinate ceiling equipment and access (`S07.MEP.2.06`)
- [ ] Prepare preformatted HVAC documentation for Jackson (`S07.MEP.2.06A`)
- [ ] Prepare equipment schedules, drawings and specs (`S07.MEP.2.07`)

#### S07.MEP.3 — Design electrical systems

Type: Task. Owner: Thomas. Parent: S07.MEP.

Duration: 6 days. Lag: 0 days. Predecessors: S07.MEP.1 (FS), S07.ARC.1.05A (FS).

- [ ] Set design criteria and demand assumptions (`S07.MEP.3.01`)
- [ ] Develop lighting layouts and fixture specs (`S07.MEP.3.02`)
- [ ] Develop power outlet layouts (`S07.MEP.3.03`)
- [ ] Identify fixed equipment loads (`S07.MEP.3.04`)
- [ ] Develop distribution boards, circuits and cable routes (`S07.MEP.3.05`)
- [ ] Prepare load calculations and panel schedules (`S07.MEP.3.06`)
- [ ] Coordinate routes with ceilings, joinery and structure (`S07.MEP.3.07`)
- [ ] Design CCTV and security systems (`S07.MEP.3.07A`)
- [ ] Design TV distribution (`S07.MEP.3.07B`)
- [ ] Design internet and data distribution (`S07.MEP.3.07C`)
- [ ] Prepare preformatted electrical and low-voltage documentation (`S07.MEP.3.07D`)
- [ ] Prepare drawings, schedules and specs (`S07.MEP.3.08`)

#### S07.MEP.4 — Design plumbing and drainage

Type: Task. Owner: Christo. Parent: S07.MEP.

Duration: 6 days. Lag: 0 days. Predecessors: S07.MEP.1 (FS), S07.ARC.1.05A (FS).

- [ ] Set water demand and supply requirements (`S07.MEP.4.01`)
- [ ] Develop hot and cold water distribution (`S07.MEP.4.02`)
- [ ] Develop sanitary drainage and venting (`S07.MEP.4.03`)
- [ ] Develop rainwater drainage (`S07.MEP.4.04`)
- [ ] Identify risers, tanks, pumps and plant (`S07.MEP.4.05`)
- [ ] Coordinate fixtures, kitchens and wet areas (`S07.MEP.4.06`)
- [ ] Check gradients, access and serviceability (`S07.MEP.4.07`)
- [ ] Prepare preformatted plumbing documentation for Jackson (`S07.MEP.4.07A`)
- [ ] Prepare drawings, schedules and specs (`S07.MEP.4.08`)

#### S07.MEP.5 — Design fire protection and life safety

Type: Task. Owner: Thomas. Parent: S07.MEP.

Duration: 5 days. Lag: 0 days. Predecessors: S07.MEP.1 (FS), S07.ARC.1.05A (FS).

- [ ] Confirm fire strategy and design responsibility (`S07.MEP.5.01`)
- [ ] Identify detection and alarm requirements (`S07.MEP.5.02`)
- [ ] Develop suppression layouts (`S07.MEP.5.03`)
- [ ] Coordinate emergency lighting and signage (`S07.MEP.5.04`)
- [ ] Coordinate equipment locations and access (`S07.MEP.5.05`)
- [ ] Prepare drawings, schedules and specs (`S07.MEP.5.06`)

#### S07.MEP.6 — Coordinate MEP internally and issue for multidisciplinary coordination

Type: Task. Owner: Christo + Thomas. Parent: S07.MEP.

Duration: 4 days. Lag: 0 days. Predecessors: S07.MEP.2 (FS), S07.MEP.3 (FS), S07.MEP.4 (FS), S07.MEP.5 (FS), S07.BIM.1 (FF).

- [ ] Combine mechanical, electrical and plumbing models (`S07.MEP.6.01`)
- [ ] Review internal clashes and routing (`S07.MEP.6.02`)
- [ ] Check plant access and maintenance clearances (`S07.MEP.6.03`)
- [ ] Before locking MEP layouts, verify plant, routes, risers, ceiling zones, drainage and penetrations against agreed interfaces (`S07.MEP.6.04`)
- [ ] Verify schedules and drawings against model (`S07.MEP.6.05`)
- [ ] Prepare issue and outstanding-items register (`S07.MEP.6.06`)

#### S07.MEP.G6 — G6 Discipline package review: MEP

Type: Gate. Owner: Bruce. Parent: S07.MEP.

Duration: 0 days. Lag: 0 days. Predecessors: S07.MEP.6 (FS).

### S07.VIS — Visualization lane (conditional)

#### S07.VIS.1 — Set up visualization pipeline

Type: Task. Owner: Visualization team. Parent: S07.VIS.

Duration: 2 days. Lag: 0 days. Predecessors: S06.LEAD.4 (FS).

- [ ] Confirm visualization scope, views and number of images (`S07.VIS.1.01`)
- [ ] Agree export format (Datasmith) and refresh procedure with Architecture (`S07.VIS.1.02`)
- [ ] Set up project in the rendering software (`S07.VIS.1.03`)
- [ ] Set up material library and lighting standards (`S07.VIS.1.04`)

#### S07.VIS.2 — Produce interior visualizations

Type: Task. Owner: Visualization team. Parent: S07.VIS.

Duration: 6 days. Lag: 0 days. Predecessors: S07.VIS.1 (FS), S07.ARC.1 (FS).

- [ ] Receive and check interior Datasmith export (`S07.VIS.2.01`)
- [ ] Assign render materials and lighting (`S07.VIS.2.02`)
- [ ] Set up cameras and scenes by room (`S07.VIS.2.03`)
- [ ] Produce draft renders (`S07.VIS.2.04`)
- [ ] Review drafts with the interior designer (`S07.VIS.2.05`)
- [ ] Revise and finalize images (`S07.VIS.2.06`)

#### S07.VIS.2.03.01 — Bedrooms interior visualization

Type: Task. Owner: Visualization team. Parent: S07.VIS.2.03.

Duration: 2 days. Lag: 0 days. Predecessors: S07.VIS.2 (SS).

- [ ] Import bedroom scenes from the interior export (`S07.VIS.2.03.01.01`)
- [ ] Set camera views per bedroom (`S07.VIS.2.03.01.02`)
- [ ] Render, review and revise (`S07.VIS.2.03.01.03`)

#### S07.VIS.2.03.02 — Living and dining areas visualization

Type: Task. Owner: Visualization team. Parent: S07.VIS.2.03.

Duration: 3 days. Lag: 0 days. Predecessors: S07.VIS.2 (SS).

- [ ] Import living and dining scenes from the interior export (`S07.VIS.2.03.02.01`)
- [ ] Set camera views (`S07.VIS.2.03.02.02`)
- [ ] Render, review and revise (`S07.VIS.2.03.02.03`)

#### S07.VIS.2.03.03 — Kitchens and bathrooms visualization

Type: Task. Owner: Visualization team. Parent: S07.VIS.2.03.

Duration: 2 days. Lag: 0 days. Predecessors: S07.VIS.2 (SS).

- [ ] Import kitchen and bathroom scenes from the interior export (`S07.VIS.2.03.03.01`)
- [ ] Set camera views (`S07.VIS.2.03.03.02`)
- [ ] Render, review and revise (`S07.VIS.2.03.03.03`)

#### S07.VIS.3 — Produce exterior visualizations

Type: Task. Owner: Visualization team. Parent: S07.VIS.

Duration: 5 days. Lag: 0 days. Predecessors: S07.VIS.1 (FS), S07.ARC.2 (FF).

- [ ] Receive and check exterior Datasmith export (`S07.VIS.3.01`)
- [ ] Assign render materials, landscape and lighting (`S07.VIS.3.02`)
- [ ] Set up cameras and scenes by view (`S07.VIS.3.03`)
- [ ] Produce draft renders (`S07.VIS.3.04`)
- [ ] Review drafts with the exterior designer (`S07.VIS.3.05`)
- [ ] Revise and finalize images (`S07.VIS.3.06`)

#### S07.VIS.4 — Prepare presentation visuals

Type: Task. Owner: Visualization team. Parent: S07.VIS.

Duration: 2 days. Lag: 0 days. Predecessors: S07.VIS.2 (FS), S07.VIS.3 (FS), S07.VIS.2.03.01 (FS), S07.VIS.2.03.02 (FS), S07.VIS.2.03.03 (FS).

- [ ] Compile images, animations or walkthroughs (`S07.VIS.4.01`)
- [ ] Check visuals against the current model revision (`S07.VIS.4.02`)
- [ ] Issue visuals to the lead architect for client review (`S07.VIS.4.03`)
- [ ] Re-render after approved design changes (`S07.VIS.4.04`)

### S07.QS — QS / quantities lane: early estimate (conditional)

#### S07.QS.1 — Prepare early cost estimate

Type: Task. Owner: QS / cost team. Parent: S07.QS.

Duration: 4 days. Lag: 0 days. Predecessors: S06.LEAD.4 (FS).

- [ ] Receive reference model and area schedule (`S07.QS.1.01`)
- [ ] Set cost basis, rates and allowances (`S07.QS.1.02`)
- [ ] Extract preliminary quantities from the model (`S07.QS.1.03`)
- [ ] Prepare estimate by element or area (`S07.QS.1.04`)
- [ ] Report cost risks to the lead architect (`S07.QS.1.05`)
- [ ] Update the estimate after each issued model revision (`S07.QS.1.06`)

### S07.BIM — Early design coordination

#### S07.BIM.1 — Run early design interface and cost review

Type: Task. Owner: Adelin + Bruce. Parent: S07.BIM.

Duration: 2 days. Lag: 0 days. Predecessors: S07.ARC.4 (FS), S07.STR.1 (FS), S07.MEP.1 (FS), S07.QS.1 (FS; only if early QS is in scope).

- [ ] Review grids, levels, shafts, ceiling zones and major openings on shared views (`S07.BIM.1.01`)
- [ ] Review early estimate against the budget where QS is in scope; record variance and action (`S07.BIM.1.02`)
- [ ] Assign each open interface or cost action to an owner and set a due date (`S07.BIM.1.03`)
- [ ] Agree structural and MEP interface decisions before optimization or layout lock; log approved exceptions and affected revisions (`S07.BIM.1.04`)
- [ ] Publish review record and distribute actions to architecture, structure and MEP (`S07.BIM.1.05`)

## S08 — Interdisciplinary coordination

### S08.BIM — Coordination lane

#### S08.BIM.1 — Consolidate models

Type: Task. Owner: Adelin. Parent: S08.BIM.

Duration: 2 days. Lag: 0 days. Predecessors: S07.ARC.G6 (FS), S07.STR.G6 (FS), S07.MEP.G6 (FS).

- [ ] Receive architectural, structural and MEP issues (`S08.BIM.1.01`)
- [ ] Verify versions, coordinates, units, levels and grids (`S08.BIM.1.02`)
- [ ] Check links and exchange settings (`S08.BIM.1.03`)
- [ ] Assemble federated model (`S08.BIM.1.04`)
- [ ] Log missing or incompatible inputs (`S08.BIM.1.05`)

#### S08.BIM.2 — Detect clashes and create issues

Type: Task. Owner: Adelin. Parent: S08.BIM.

Duration: 3 days. Lag: 0 days. Predecessors: S08.BIM.1 (FS).

- [ ] Run architecture vs structure clash checks (`S08.BIM.2.01`)
- [ ] Run architecture vs MEP clash checks (`S08.BIM.2.02`)
- [ ] Run structure vs MEP clash checks (`S08.BIM.2.03`)
- [ ] Identify critical clashes and non-geometric issues (`S08.BIM.2.04`)
- [ ] Classify by severity, location, discipline and required date (`S08.BIM.2.05`)
- [ ] Create issue records and assign owners (one task per clash group) (`S08.BIM.2.06`)

#### S08.BIM.3 — Resolve and verify clashes

Type: Task. Owner: Adelin. Parent: S08.BIM.

Duration: 6 days. Lag: 0 days. Predecessors: S08.BIM.2 (FS).

- [ ] Review assigned issues (`S08.BIM.3.01`)
- [ ] Agree resolution with affected disciplines (`S08.BIM.3.02`)
- [ ] Assess design, cost, programme and compliance impact (`S08.BIM.3.03`)
- [ ] Consolidate coordination comments; update affected models and drawings (`S08.BIM.3.04`)
- [ ] Re-run clash checks (`S08.BIM.3.05`)
- [ ] Verify and close issue with evidence (`S08.BIM.3.06`)
- [ ] Escalate unresolved issues to lead architect (`S08.BIM.3.07`)

#### S08.BIM.5 — Run a civil and excavation clash check on the combined model. Close issues and rerun structural analysis if any clash fix changes its assumptions.

Type: Task. Owner: Adelin + Albert. Parent: S08.BIM.

Duration: 3 days. Lag: 0 days. Predecessors: S08.BIM.3 (FS), S07.STR.9 (FS).

#### S08.BIM.4 — Review design integration

Type: Task. Owner: Adelin. Parent: S08.BIM.

Duration: 2 days. Lag: 0 days. Predecessors: S08.BIM.5 (FS).

- [ ] Review architectural layouts against structural drawings and mechanical systems (`S08.BIM.4.01`)
- [ ] Coordinate plumbing with walls, floors and finishes; electrical with ceilings and interiors (`S08.BIM.4.02`)
- [ ] Verify structural openings and service penetrations (`S08.BIM.4.03`)
- [ ] Verify equipment access and maintenance clearances (`S08.BIM.4.04`)
- [ ] Review drainage, plant, shaft and riser interfaces (`S08.BIM.4.05`)
- [ ] Run interdisciplinary design review and verify model and drawing consistency (`S08.BIM.4.06`)
- [ ] Approve coordinated model for final documentation (`S08.BIM.4.07`)

#### S08.BIM.G7 — G7 Coordination sign-off

Type: Gate. Owner: Adelin + Bruce. Parent: S08.BIM.

Duration: 0 days. Lag: 0 days. Predecessors: S08.BIM.4 (FS).

### S08.CHG — Change control lane (continuous)

#### S08.CHG.1 — Manage design changes continuously from G5 through handover

Type: Task. Owner: Bruce. Parent: S08.CHG.

Duration: 0 days. Lag: 0 days. Predecessors: S06.LEAD.G5 (FS).

- [ ] Log change request and reason (`S08.CHG.1.01`)
- [ ] Identify affected tasks, disciplines, models and deliverables (`S08.CHG.1.02`)
- [ ] Assess technical, regulatory, cost and programme impacts (`S08.CHG.1.03`)
- [ ] Obtain client / lead architect approval (`S08.CHG.1.04`)
- [ ] Create or revise tasks for approved change work (`S08.CHG.1.05`)
- [ ] Update models and document revisions (`S08.CHG.1.06`)
- [ ] Record superseded versions and audit trail (`S08.CHG.1.07`)

## S09 — Quality control & client approval

### S09.LEAD — Lead architect lane

#### S09.LEAD.1 — Review quality by department

Type: Task. Owner: Bruce. Parent: S09.LEAD.

Duration: 3 days. Lag: 0 days. Predecessors: S08.BIM.G7 (FS).

- [ ] Review architectural drawings, schedules and model (`S09.LEAD.1.01`)
- [ ] Review structural calculations, drawings and model (`S09.LEAD.1.02`)
- [ ] Review MEP calculations, drawings, schedules and model (`S09.LEAD.1.03`)
- [ ] Verify drawing-model consistency (`S09.LEAD.1.04`)
- [ ] Check dimensions, annotations, specs and references (`S09.LEAD.1.05`)
- [ ] Log comments and close actions (`S09.LEAD.1.06`)

#### S09.LEAD.2 — Review as lead architect / design manager

Type: Task. Owner: Bruce. Parent: S09.LEAD.

Duration: 2 days. Lag: 0 days. Predecessors: S09.LEAD.1 (FS).

- [ ] Review all discipline packages (`S09.LEAD.2.01`)
- [ ] Review coordination report and open issues (`S09.LEAD.2.02`)
- [ ] Check compliance with brief and client decisions (`S09.LEAD.2.03`)
- [ ] Identify risks, exclusions and assumptions (`S09.LEAD.2.04`)
- [ ] Request corrections and verify close-out (`S09.LEAD.2.05`)
- [ ] Authorize issue for client review (`S09.LEAD.2.06`)

#### S09.LEAD.5 — Record budget position before client review: confirm QS scope; if in scope, review latest estimate and agree variance actions or acceptance

Type: Task. Owner: Bruce. Parent: S09.LEAD.

Duration: 1 days. Lag: 0 days. Predecessors: S09.LEAD.2 (FS), S07.QS.1 (FS; only if early QS is in scope).

#### S09.LEAD.3 — Run client review and design approval; require current visuals before issue if in scope

Type: Task. Owner: Bruce. Parent: S09.LEAD.

Duration: 5 days. Lag: 3 days. Predecessors: S09.LEAD.5 (FS), S07.VIS.4 (FS; only if visuals are in scope).

- [ ] Prepare coordinated design issue (`S09.LEAD.3.01`)
- [ ] Present design and key technical decisions (`S09.LEAD.3.02`)
- [ ] Log client comments (`S09.LEAD.3.03`)
- [ ] Classify comments and assess change impact (`S09.LEAD.3.04`)
- [ ] Assign approved revisions (`S09.LEAD.3.05`)
- [ ] If revising the design, recheck any budget impact where QS is in scope before re-issue (`S09.LEAD.3.06`)
- [ ] Obtain written design sign-off (`S09.LEAD.3.07`)

#### S09.LEAD.G8 — G8 Final design approval

Type: Gate. Owner: Client + Bruce. Parent: S09.LEAD.

Duration: 0 days. Lag: 0 days. Predecessors: S09.LEAD.3 (FS).

#### S09.LEAD.4 — Freeze design and control revisions

Type: Task. Owner: Bruce. Parent: S09.LEAD.

Duration: 1 days. Lag: 0 days. Predecessors: S09.LEAD.G8 (FS).

- [ ] Confirm reviews and approvals are complete (`S09.LEAD.4.01`)
- [ ] Close or formally carry forward open issues (`S09.LEAD.4.02`)
- [ ] Record approved model and drawing revisions (`S09.LEAD.4.03`)
- [ ] Freeze design baseline (`S09.LEAD.4.04`)
- [ ] Route later changes through change control (`S09.LEAD.4.05`)

## S10 — Technical documentation & handover

### S10.DOC — Documentation lane

#### S10.DOC.1 — Set up drawing sheets and sets

Type: Task. Owner: Jackson. Parent: S10.DOC.

Duration: 4 days. Lag: 0 days. Predecessors: S09.LEAD.4 (FS).

- [ ] Define drawing register and sheet numbering (`S10.DOC.1.01`)
- [ ] Set title blocks, scales and drawing standards (`S10.DOC.1.02`)
- [ ] Create sheets from coordinated model views (`S10.DOC.1.03`)
- [ ] Check views, annotations and dimensions (`S10.DOC.1.04`)
- [ ] Assemble architectural, structural and MEP drawing sets (`S10.DOC.1.05`)

#### S10.DOC.2 — Compile schedules, specifications and notes

Type: Task. Owner: Jackson. Parent: S10.DOC.

Duration: 5 days. Lag: 0 days. Predecessors: S09.LEAD.4 (FS).

- [ ] Compile door, window, finish and equipment schedules (`S10.DOC.2.01`)
- [ ] Compile specifications (`S10.DOC.2.02`)
- [ ] Compile design notes and general notes (`S10.DOC.2.03`)
- [ ] Verify schedules against the model (`S10.DOC.2.04`)

#### S10.DOC.4 — Validate, sign and release the final structural package against the frozen design; verify civil and multidisciplinary close-out

Type: Task. Owner: Jules. Parent: S10.DOC.

Duration: 4 days. Lag: 0 days. Predecessors: S09.LEAD.4 (FS), S07.STR.9 (FS), S08.BIM.G7 (FS).

#### S10.DOC.5 — Verify MEP drawings and schedules against the frozen design, close outstanding issues and approve the package for issue.

Type: Task. Owner: Christo + Thomas. Parent: S10.DOC.

Duration: 4 days. Lag: 0 days. Predecessors: S09.LEAD.4 (FS).

#### S10.DOC.3 — Check and issue documentation

Type: Task. Owner: Jackson. Parent: S10.DOC.

Duration: 3 days. Lag: 0 days. Predecessors: S10.DOC.1 (FF), S10.DOC.2 (FF), S10.DOC.4 (FS), S10.DOC.5 (FS).

- [ ] Check drawing sets against the deliverables register (`S10.DOC.3.01`)
- [ ] Check revision history and revision marks (`S10.DOC.3.02`)
- [ ] Resolve review comments (`S10.DOC.3.03`)
- [ ] Export sheets in agreed formats (`S10.DOC.3.04`)
- [ ] Hand document package to the lead architect (`S10.DOC.3.05`)

### S10.QS — QS / quantities lane: final quantities (conditional)

#### S10.QS.1 — Prepare final quantities and BOQ

Type: Task. Owner: QS / cost team. Parent: S10.QS.

Duration: 6 days. Lag: 0 days. Predecessors: S09.LEAD.4 (FS).

- [ ] Receive frozen model and schedules (`S10.QS.1.01`)
- [ ] Extract final quantities by discipline (`S10.QS.1.02`)
- [ ] Cross-check quantities against model schedules (`S10.QS.1.03`)
- [ ] Prepare BOQ in the agreed format (`S10.QS.1.04`)
- [ ] Price the BOQ (`S10.QS.1.05`)
- [ ] Review BOQ with the lead architect and issue (`S10.QS.1.06`)

### S10.LEAD — Lead architect lane

#### S10.LEAD.1 — Issue handover package only after the final BOQ is received or QS is marked not applicable

Type: Task. Owner: Bruce. Parent: S10.LEAD.

Duration: 1 days. Lag: 0 days. Predecessors: S10.DOC.3 (FS), S10.QS.1 (FS; only if QS is in scope).

- [ ] Receive drawing sets from the documentation lane (`S10.LEAD.1.01`)
- [ ] If QS is in scope, receive the final BOQ before handover issue; otherwise mark Not applicable (`S10.LEAD.1.02`)
- [ ] Compile coordinated BIM model in agreed formats (`S10.LEAD.1.03`)
- [ ] Check deliverables register and file naming (`S10.LEAD.1.04`)
- [ ] Obtain internal authorization to issue (`S10.LEAD.1.05`)
- [ ] Issue package and record transmittal, recipient and revision (`S10.LEAD.1.06`)
- [ ] Archive issued and superseded information (`S10.LEAD.1.07`)

#### S10.LEAD.G9 — G9 Handover acceptance

Type: Gate. Owner: Bruce + Client. Parent: S10.LEAD.

Duration: 0 days. Lag: 2 days. Predecessors: S10.LEAD.1 (FS).
