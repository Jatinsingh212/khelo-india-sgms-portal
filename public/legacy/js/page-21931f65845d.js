
  const escHtml = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const R = (status, title, desc) => ({ status, title, desc });

  const ICONS = {
    incentive: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21V10l5 3V10l5 3V10l5 3V5h3v16z"/><path d="M7 17h2M12 17h2M17 17h1"/></svg>',
    intervention: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.4 5.6 6 .6-4.5 4 1.3 5.9L12 16.1l-5.2 3 1.3-5.9-4.5-4 6-.6z"/></svg>'
  };

  const FY_LAST = n => { const d = new Date(), end = d.getFullYear() - (d.getMonth() < 9 ? 1 : 0); return Array.from({ length: n }, (_, i) => `${end - 1 - i}-${String(end - i).slice(2)}`); };
  const COMPONENTS = {
    '1.2': {
      name: '1.2 Anchor Investment Support', title: 'Anchor Investment Support', outlay: 'As per Guidelines',
      guideline: { file: 'Khelo India Sports Goods Manufacturing Scheme Operational Guidelines.pdf#page=28', type: 'PDF' },
      overview: 'Capital support for anchor investors manufacturing sports goods inside designated Sports Goods Manufacturing Zones, released as production is achieved.',
      eligibility: [
        'Meets the minimum eligible investment inside an SGMZ (alone or with ancillary units, vendors or suppliers in the same zone) as per the Operational Guidelines',
        'Investment within 4 years of the SGMZ notification',
        'Not availing Turnover Linked Support, or any PLI or similar scheme, for the same project'
      ],
      process: ['Apply online with the DPR and the documents listed', 'Under review', 'Decision'],
      fields: [
        { id: 'type', label: 'Applicant type', options: ['Company', 'LLP', 'Registered partnership firm', 'Foreign company manufacturing in India', 'National or global brand', 'Renowned retail chain'] },
        { id: 'nature', label: 'Project', options: ['Greenfield project', 'Expansion project'] },
        { id: 'invest', label: 'Investment inside SGMZ incl. ancillary units (₹ Cr)' },
        { id: 'product', label: 'Products you will manufacture, with HS Codes', text: true, placeholder: 'e.g. Cricket bats and pads, HS 9506 99' },
        { id: 'ecosys', label: 'Counting the investment of ancillary units, vendors or suppliers?', options: ['No', 'Yes'] },
        { id: 'pli', label: 'Availing Turnover Linked Support, or any PLI or similar scheme, for this project?', options: ['No', 'Yes'] }
      ],
      check: v => {
        const hs = /9506/.test(v.product || ''), min = hs ? 50 : 100;
        if (v.pli === 'Yes') return R('fail', 'Not eligible: the project cannot also receive Turnover Linked Support or a PLI', 'Anchor Investment Support is not available for a project that receives Turnover Linked Support or any PLI or similar production-linked scheme (paragraph 3.2.13).');
        if (!String(v.product || '').trim()) return R('fail', 'Write the products you will manufacture', 'Name the products and their HS Codes. Sports equipment under HS Code 9506 qualifies for a lower minimum threshold under the Guidelines.');
        if (!(v.invest >= min)) return R('fail', 'Not eligible: below minimum investment', 'The investment entered is below the minimum threshold prescribed in the Operational Guidelines. The minimum may be met together with ancillary units, vendors or suppliers in the same SGMZ.');
        return R('pass', 'Eligible for Anchor Investment Support', 'Investment-linked assistance is determined in accordance with the Operational Guidelines and released progressively against verified production.');
      },
      docs: (v = {}) => [
        'Board Resolution or Authorisation Letter (Annexure 3-C1)',
        'Self-certified Qualification Criteria and Net Worth Certificate (Annexure 3-D)',
        'Detailed Project Report (Annexure 3-N)',
        'Certificate of Incorporation or Registration',
        'PAN and GST Registration',
        ...FY_LAST(3).map(y => `Audited Financial Statements, FY ${y}`),
        'Products to be manufactured, with HS classification',
        'Land allotment, lease or possession in the SGMZ',
        'Means of finance and financing documents',
        'Statutory approvals, licences and clearances',
        ...(v.ecosys === 'Yes' ? ['Integrated Manufacturing Ecosystem Details (Annexure 3-J)', 'Declarations from Participating Entities (Annexure 3-K)'] : []),
        ...(v.nature === 'Expansion project' ? ['Statutory Auditor Certificate on Baseline (Annexure 3-L)'] : []),
        ...(/Foreign/.test(v.type || '') ? ['Foreign investment and beneficial ownership details'] : []),
        'Integrity Compliance, Part A (Annexure 3-H)',
        'Consolidated Declarations and Undertakings (Annexure 3-P)',
        'Declaration of Other Government Assistance (Annexure 3-M7)'
      ]
    },

    '1.1': {
      name: '1.1 Support for Setting up SGMZ', title: 'Support for Setting up Sports Goods Manufacturing Zones', outlay: 'As per Guidelines',
      guideline: { file: 'Khelo India Sports Goods Manufacturing Scheme Operational Guidelines.pdf#page=15', type: 'PDF' },
      overview: 'Support for sports-specific common infrastructure and facilities in Sports Goods Manufacturing Zones.',
      eligibility: [
        'Proposal by a State Industrial Development Corporation or Authority, an industrial park developer or a private industrial estate developer',
        'Industrial park or area of at least 300 acres under BHAVYA, the National Industrial Corridor programme or another Government industrial infrastructure framework',
        'At least 60% of the land earmarked for sports goods manufacturing',
        'Land in possession and free of encumbrance on the date of application',
        'Private developers: incorporated in India, with a net worth of at least 15% of the project cost'
      ],
      process: ['Submit the proposal online with the DPR and the documents listed', 'Under review', 'Decision'],
      fields: [
        { id: 'type', label: 'Applicant type', options: ['State Industrial Development Corporation or Authority', 'Existing industrial park developer', 'Private industrial estate developer', 'Consortium or joint venture of Indian entities'] },
        { id: 'zone', label: 'Proposal type', options: ['Zone with financial assistance', 'Zone notified without financial assistance'] },
        { id: 'land', label: 'Land area of the industrial park or area (acres)' },
        { id: 'mfg', label: 'Land earmarked for sports goods manufacturing (%)' },
        { id: 'possess', label: 'Is the land in possession and free of encumbrance, dispute and litigation today?', options: ['Yes', 'No'] }
      ],
      check: v => {
        if (!(v.land >= 300)) return R('fail', 'Not eligible: the land parcel must be at least 300 acres', `Entered: ${v.land || 0} acres.`);
        if (!(v.mfg >= 60)) return R('fail', 'Not eligible: at least 60% of the land must be for sports goods manufacturing', `Entered: ${v.mfg || 0}%.`);
        if (v.possess === 'No') return R('fail', 'Not eligible yet: the land must be in possession and free of encumbrance', 'On the date of application the land must be with you, the industrial infrastructure framework or its implementing agency, free from encumbrance, dispute and litigation (paragraph 2.2.9).');
        if (/without/.test(v.zone || '')) return R('pass', 'Eligible to apply for notification as an SGMZ', 'Up to two more zones may be notified without financial assistance. Units in the zone can still apply under the other Sub-components.');
        return R('pass', 'Eligible to submit an SGMZ proposal', 'Assistance of up to 60% of the eligible project cost, for sports-specific common infrastructure and facilities.');
      },
      docs: (v = {}) => /without/.test(v.zone || '') ? [
        'Application for an additional SGMZ without financial assistance (Annexure 2-E)',
        'Land ownership, possession or development rights, with encumbrance statement',
        'Location, cadastral and site maps with the proposed SGMZ boundary',
        'Land-use plan reserving at least 60% for sports goods manufacturing',
        'Existing infrastructure and utilities',
        'Declarations on accuracy and no duplicate public funding'
      ] : [
        'Proposal Form, with the undertaking (Annexure 2-B)',
        'Detailed Project Report (Annexure 2-C)',
        'Infrastructure Funding and No-Duplication Statement (Annexure 2-D)',
        'Authorisation and constitutional documents',
        'Selected industrial infrastructure framework and its implementing agency',
        'Land ownership, possession or development rights, with encumbrance statement',
        'Location, cadastral and site maps with the proposed SGMZ boundary',
        'Existing or sanctioned infrastructure and utility capacity',
        'Road, rail, port and airport connectivity',
        'Stakeholder consultation and demand evidence',
        'Investor or occupancy commitments, including anchor investor letters',
        'Committed funding for the balance project cost',
        'State Government undertaking on clearances and external infrastructure',
        ...(/State/.test(v.type || '') ? ['State Government recommendation'] : []),
        ...(/Private|Consortium/.test(v.type || '') ? ['Net Worth Certificate from a Chartered Accountant (at least 15% of project cost)', `Audited Financial Statements, FY ${FY_LAST(1)[0]}`] : []),
        'Declarations on accuracy and no duplicate public funding'
      ]
    },

    '1.3': {
      name: '1.3 Turnover Linked Support', title: 'Turnover Linked Support', outlay: 'As per Guidelines',
      guideline: { file: 'Khelo India Sports Goods Manufacturing Scheme Operational Guidelines.pdf#page=42', type: 'PDF' },
      overview: 'Performance-linked incentive on incremental turnover of eligible sports goods made in India, for new and expanding units.',
      eligibility: [
        'Meets the minimum eligible investment prescribed in the Operational Guidelines, excluding land and administrative buildings',
        'First year of investment in FY 2026-27, 2027-28 or 2028-29',
        'Meets the turnover growth benchmarks prescribed in the Operational Guidelines',
        'Products under HS Code 9506; inside an SGMZ, other sports goods too'
      ],
      process: ['Apply online with the DPR and the documents listed', 'Under review', 'Decision'],
      fields: [
        { id: 'type', label: 'Applicant type', options: ['Company', 'LLP', 'MSME with Udyam Registration', 'Recognised start-up'] },
        { id: 'project', label: 'Project type', options: ['Greenfield', 'Brownfield'] },
        { id: 'invest', label: 'Investment excl. land & admin buildings (₹ Cr)' }
      ],
      check: v => {
        if (!(v.invest >= 10)) return R('fail', 'Not eligible: below minimum investment', 'The investment entered is below the minimum prescribed in the Operational Guidelines (excluding land and administrative buildings).');
        const base = v.project === 'Greenfield' ? 'meeting the greenfield turnover benchmark in the Operational Guidelines' : 'meeting the brownfield turnover growth benchmark in the Operational Guidelines';
        return R('pass', 'Eligible for Turnover Linked Support', `Requires ${base}. Subject to annual and cumulative ceilings in the Operational Guidelines.`);
      },
      docs: (v = {}) => [
        'Detailed Project Report or investment plan (Annexure 4-B)',
        'Statement of Eligible Investment (Annexure 4-C)',
        'Certificate of Incorporation or Registration',
        'PAN and GST Registration',
        ...(/MSME/.test(v.type || '') ? ['Udyam Registration Certificate'] : []),
        ...FY_LAST(v.project === 'Brownfield' ? 3 : 1).map(y => `Audited Financial Statements, FY ${y}`),
        'Eligible products with HS classification',
        'Evidence of means of finance',
        'Statutory approvals available',
        ...(v.project === 'Brownfield' ? [
          ...FY_LAST(3).map(y => `Audited turnover of eligible products, FY ${y}`),
          'Existing capacity, and the plan for separate accounts'
        ] : []),
        'Integrity undertaking',
        'Declaration and Undertaking (Annexure 4-H)'
      ]
    },

    '1.4': {
      name: '1.4 Support for Existing Clusters', title: 'Support for Existing Clusters', outlay: 'As per Guidelines',
      guideline: { file: 'Khelo India Sports Goods Manufacturing Scheme Operational Guidelines.pdf#page=54', type: 'PDF' },
      overview: 'Upgrading common infrastructure and facilities in established sports goods clusters, shared by the cluster enterprises.',
      eligibility: [
        'Proposal by a State Government corporation, agency, authority or State-promoted SPV',
        'At least 5 operational sports goods manufacturing enterprises in the cluster',
        'At least 3 years of sustained manufacturing activity in the cluster',
        'State Government contributes at least 50% of the approved project cost',
        'Land and building owned, or leased for the useful life of the assets'
      ],
      process: ['Apply online with the DPR and the documents listed', 'Under review', 'Decision'],
      fields: [
        { id: 'type', label: 'Applicant type', options: ['State Government corporation, agency, authority or SPV', 'Private developer, industry association or other body'] },
        { id: 'units', label: 'Operational sports goods manufacturing enterprises in the cluster' },
        { id: 'years', label: 'Years of sustained manufacturing activity in the cluster' },
        { id: 'state', label: 'State contribution to project cost (%)' },
        { id: 'land', label: 'Land or building for the facilities', options: ['Owned by the applicant or the Operating Entity', 'Leased for the useful life of the assets', 'Leased from a member enterprise or its promoters', 'Not identified yet'] }
      ],
      check: v => {
        if (/Private/.test(v.type || '')) return R('fail', 'Not eligible to apply directly: proposals come from the State agency', 'Industry associations, developers and similar bodies can propose a facility to the State Government agency, which applies (paragraph 5.2.2).');
        if (v.units !== undefined && !(v.units >= 5)) return R('fail', 'Not eligible: the cluster needs at least 5 operational enterprises', 'The AMC may relax this for a cluster of strategic importance (paragraph 5.2.7).');
        if (v.years !== undefined && !(v.years >= 3)) return R('fail', 'Not eligible: at least 3 years of sustained manufacturing activity', 'Counted up to the date of application (paragraph 5.2.7).');
        if (!(v.state >= 50)) return R('fail', 'Not eligible: State contribution must be at least 50%', 'The Government of India pays up to 50% and the State Government at least 50% of the approved project cost.');
        if (/member|Not identified/.test(v.land || '')) return R('fail', 'Not eligible yet: the land or building does not qualify', 'It must be owned by the applicant or the Operating Entity, or leased for the useful life of the assets; it cannot be leased from a member enterprise or its promoters (paragraph 5.2.9).');
        return R('pass', 'Eligible to submit a cluster proposal', 'The Government of India pays up to 50% of the approved project cost for common facilities.');
      },
      docs: () => [
        'Detailed Project Report with the enterprise demand survey (Annexure 5-B)',
        'State Government commitment to contribute at least 50%',
        'Details of the proposed Operating Entity',
        'Land ownership, possession or availability',
        'Organisational documents of the applicant and the Operating Entity',
        `Audited Financial Statements, FY ${FY_LAST(1)[0]}`,
        'Certificate of Compliance with Financial Rules (Annexure 5-C)'
      ]
    },

    '2.1': {
      name: '2.1 Certification and Testing Support', title: 'Certification and Testing Support', outlay: 'As per Guidelines',
      guideline: { file: 'Khelo India Sports Goods Manufacturing Scheme Operational Guidelines.pdf#page=66', type: 'PDF' },
      overview: 'Reimbursement of certification charges paid to recognised International Sports Federations or their accredited bodies.',
      eligibility: [
        'Private Limited Company, LLP, registered Partnership Firm or Proprietorship, at least 51% Indian-owned',
        'Sports equipment under HS Code 9506, certified by a recognised International Sports Federation or its accredited body',
        'Up to 70% of the cost for first-time certification and up to 50% for renewal',
        'Claim within 3 months of the certificate being issued',
        'No reimbursement for the same certificate under any other scheme'
      ],
      process: ['Apply online with the documents listed', 'Under review', 'Decision'],
      fields: [
        { id: 'type', label: 'Applicant type', options: ['Private Limited Company', 'LLP', 'Registered Partnership Firm', 'Proprietorship', 'Other'] },
        { id: 'owned', label: 'Share owned by resident Indian citizens or Indian-owned companies (%)' },
        { id: 'cert', label: 'Certification', options: ['First-time', 'Renewal'] },
        { id: 'granted', label: 'Certificate issued by a recognised International Sports Federation or its accredited body?', options: ['Yes', 'No'] },
        { id: 'months', label: 'Months since the certificate was issued' },
        { id: 'fee', label: 'Certification / testing charges paid (₹ lakh)' }
      ],
      check: v => {
        if (v.type === 'Other') return R('fail', 'Not eligible: entity type', 'Private Limited Companies, LLPs, registered Partnership Firms and Proprietorships may apply (paragraph 6.2.3).');
        if (v.owned !== undefined && !(v.owned >= 51)) return R('fail', 'Not eligible: at least 51% Indian ownership is required', 'Held by resident Indian citizens or Indian companies they own and control (paragraph 6.2.4).');
        if (v.granted === 'No') return R('fail', 'Not eligible yet: reimbursement only after the certificate is issued', 'Apply once the certificate has been issued by a recognised International Sports Federation or its accredited body.');
        if (v.months !== undefined && !(v.months >= 0 && v.months <= 3)) return R('fail', 'Not eligible: claim within 3 months of the certificate', 'The claim must be made within 3 months of the certificate being issued (paragraph 6.5.2).');
        if (!(v.fee > 0)) return R('fail', 'Enter the charges paid', 'Reimbursement is calculated on actual expenditure.');
        const rate = /^First-time/.test(v.cert || '') ? 70 : 50;
        return R('pass', `Eligible: up to ${rate}% reimbursement`, `Estimated reimbursement ₹${(v.fee * rate / 100).toFixed(2)} lakh on ₹${v.fee} lakh paid.`);
      },
      docs: () => [
        'Certificate of Incorporation (for incorporated entities)',
        'PAN',
        'GST Registration',
        'Udyam or other Registration Certificate',
        ...FY_LAST(3).map(y => `Audited Financial Statements, FY ${y}`),
        'Test reports and the product certificate',
        'Invoice or payment receipt from the federation or accredited body',
        'Self-declaration of no reimbursement elsewhere (Annexure 6-A)',
        'Undertaking: no insolvency, wilful default, debarment or blacklisting'
      ]
    },

    '2.2': {
      name: '2.2 Research and Skill Development Support', title: 'Research and Skill Development Support', outlay: 'As per Guidelines',
      guideline: { file: 'Khelo India Sports Goods Manufacturing Scheme Operational Guidelines.pdf#page=70', type: 'PDF' },
      overview: 'Centres of Excellence, ANRF research co-funding, viability gap funding for testing laboratories, and skill development.',
      eligibility: [
        'Centres of Excellence in premier institutions and research organisations',
        'Research co-funding with ANRF',
        'Viability gap funding for dedicated testing laboratories',
        'Skill development at MSDE common cost norms',
        'New proposals approved up to FY 2030-31'
      ],
      process: ['Apply online with the documents listed', 'Under review', 'Decision'],
      fields: [
        { id: 'support', label: 'Support sought', options: ['Centre of Excellence', 'ANRF Research Co-funding', 'VGF for Testing Laboratory', 'Skill Development'] },
        { id: 'type', label: 'Applicant type', options: ['Premier Educational Institution', 'Research Organisation', 'Testing Laboratory Entity', 'University or Training Provider', 'Start-up or MSME', 'Company or Industry Association', 'Consortium'] },
        { id: 'cost', label: 'Project cost (₹ Cr)' }
      ],
      check: v => {
        const OK = {
          'Centre of Excellence': ['Premier Educational Institution', 'Research Organisation'],
          'ANRF Research Co-funding': ['Premier Educational Institution', 'Research Organisation', 'University or Training Provider', 'Start-up or MSME', 'Company or Industry Association'],
          'VGF for Testing Laboratory': ['Premier Educational Institution', 'Research Organisation', 'Testing Laboratory Entity', 'Company or Industry Association', 'Consortium'],
          'Skill Development': ['Premier Educational Institution', 'Research Organisation', 'University or Training Provider', 'Company or Industry Association']
        };
        if (OK[v.support] && !OK[v.support].includes(v.type)) return R('fail', `Not eligible for ${v.support}: applicant type`, `${v.support} is open to: ${OK[v.support].join(', ')}.`);
        if (!(v.cost > 0)) return R('fail', 'Enter the project cost', 'Support is determined on the approved project cost.');
        const cap = { 'Centre of Excellence': Math.min(v.cost, 35), 'ANRF Research Co-funding': Math.min(v.cost / 2, 15), 'VGF for Testing Laboratory': Math.min(v.cost / 2, 10), 'Skill Development': v.cost }[v.support];
        const rule = { 'Centre of Excellence': 'as per Guidelines', 'ANRF Research Co-funding': 'co-funded with ANRF', 'VGF for Testing Laboratory': 'viability gap funding', 'Skill Development': 'at MSDE common cost norms' }[v.support];
        return R('pass', `Eligible: ${v.support} (${rule})`, `${v.support === 'Skill Development' ? 'The AMC approves the cost of each activity head and determines the share given as assistance (7.2.50).' : 'Maximum assistance on this project: ₹' + cap.toFixed(2) + ' Cr.'}${v.support === 'ANRF Research Co-funding' ? ' ANRF evaluates research proposals under its own programme.' : ''}`);
      },
      docs: (v = {}) => {
        const s = v.support || 'Centre of Excellence';
        const common = ['Registration certificate and governing documents', ...FY_LAST(3).map(y => `Audited accounts and audit report, FY ${y}`)];
        if (s === 'ANRF Research Co-funding') return ['Application naming the ANRF grant programme (Annexure 7-B)', ...common, 'Profiles of the Principal Investigators and the research team', 'Collaborators\' MoUs, letters of support and co-funding commitments', 'Patents, publications, completed projects and technology transfers', 'Detailed Project Report (Annexure 7-B, Part C)', 'Declaration on correctness and non-duplication of support'];
        if (s === 'VGF for Testing Laboratory') return ['Application form (Annexure 7-C)', ...common, 'Project cost and financing plan, with your contribution and the VGF sought', 'Detailed Project Report (Annexure 7-C, Part C)', 'Board Resolution or Authorisation Letter', 'Statutory approvals and clearances', 'Accreditation plan with standards and roadmap', 'Declaration on correctness of information'];
        if (s === 'Skill Development') return ['Application form (Annexure 7-D)', ...common, 'Institutional profile: training, curriculum and digital learning', 'Existing training facilities, laboratories and digital platforms', 'Industry partners\' MoUs or letters of support', 'Detailed Project Proposal (Annexure 7-D, Part C)', 'Board Resolution or Authorisation Letter', 'Declaration on correctness and non-duplication of support'];
        return ['Application form (Annexure 7-A)', ...common, 'Annual reports of the institution', 'Board Resolution or Authorisation Letter', 'Existing laboratories, testing facilities and equipment', 'Profiles of key faculty, researchers and technical staff', 'Research projects, patents, publications and technology transfers', 'Industry partners\' MoUs or letters of support', 'Detailed Project Report (Annexure 7-A, Part C)', 'Declaration on correctness of information'];
      }
    },

    '2.3': {
      name: '2.3 Start-up Support', title: 'Start-up Support', outlay: 'As per Guidelines',
      guideline: { file: 'Khelo India Sports Goods Manufacturing Scheme Operational Guidelines.pdf#page=92', type: 'PDF' },
      overview: 'Grant support for start-ups developing new sports goods, applied for through a recognised Incubator.',
      eligibility: [
        'An approved Incubator applies on behalf of the start-up',
        'Start-up recognised under the Startup India framework on the date of application',
        'At least 51% Indian ownership, kept throughout the project',
        'A project with a clear link to sports goods manufacturing, with proof of concept',
        'No other Government support for the same project'
      ],
      process: ['The Incubator applies online with the documents listed', 'Under review', 'Decision'],
      fields: [
        { id: 'type', label: 'Who is applying?', options: ['Approved Incubator, on behalf of the start-up', 'The start-up directly'] },
        { id: 'dpiit', label: 'Is the start-up recognised under the Startup India framework?', options: ['Yes', 'No'] },
        { id: 'owned', label: 'Share of the start-up owned by resident Indian citizens or Indian-owned companies (%)' },
        { id: 'ask', label: 'Grant requested (₹ lakh)' }
      ],
      check: v => {
        if (/directly/.test(v.type || '')) return R('fail', 'Apply through an approved Incubator', 'Only Incubators submit proposals, on behalf of the start-ups they support (paragraphs 8.2.1 and 8.3.1).');
        if (v.dpiit === 'No') return R('fail', 'Not eligible: start-up recognition is required', 'The start-up must hold a valid recognition certificate on the date of application (paragraph 8.2.4).');
        if (v.owned !== undefined && !(v.owned >= 51)) return R('fail', 'Not eligible: at least 51% Indian ownership is required', 'It must be kept throughout the project (paragraph 8.2.4).');
        if (!(v.ask > 0 && v.ask <= 20)) return R('fail', 'Grant exceeds Guidelines limit', 'Please enter an amount within the maximum grant limit prescribed in the Operational Guidelines.');
        return R('pass', 'Eligible for Start-up Support', 'Grant support is released in milestone-linked instalments as set out in the Operational Guidelines.');
      },
      docs: () => [
        'Project Proposal (Annexure 8-A, Part C)',
        'Incubator certificate on the start-up\'s eligibility and readiness',
        'Proof of recognition or accreditation of the Incubator',
        'Start-up Recognition Certificate',
        'Certificate of Incorporation or Registration, and PAN',
        'Shareholding pattern and ownership details',
        `Audited Financial Statements, FY ${FY_LAST(1)[0]} (where available)`,
        'Details of promoters, Project Lead and key personnel',
        'Proof of concept or prototype evidence',
        'Declaration on correctness and non-duplication of support'
      ]
    },

    '2.4': {
      name: '2.4 Branding and Outreach Support', title: 'Branding and Outreach Support', outlay: 'As per Guidelines',
      guideline: { file: 'First Draft - Operational Guidelines on Branding and Outreach Sub Component.pdf', type: 'PDF' },
      overview: 'Global sports goods fairs, investor outreach and Brand India campaigns with the Department of Commerce.',
      eligibility: [
        'Organisations with experience in international fairs or exhibitions',
        'Not blacklisted or debarred by any Government body',
        'Audited financial statements for the last 3 years'
      ],
      process: [
        'Apply online with the documents listed',
        'Under review',
        'Decision'
      ],
      fields: [
        { id: 'type', label: 'Applicant type', options: ['Event / Exhibition Agency', 'Industry Association / EPC', 'Other Organisation'] },
        { id: 'exp', label: 'Experience organising international fairs / exhibitions?', options: ['Yes', 'No'] },
        { id: 'debarred', label: 'Blacklisted or debarred by any Government body?', options: ['No', 'Yes'] }
      ],
      check: v => {
        if (v.debarred === 'Yes') return R('fail', 'Not eligible: blacklisted or debarred applicants', 'A self-declaration of not being debarred is mandatory.');
        if (v.exp === 'No') return R('fail', 'Not eligible: prior experience is required', 'Evidence of similar completed assignments must be submitted.');
        return R('pass', 'Eligible to submit a proposal', 'Undertaken in convergence with the Department of Commerce under the Export Promotion Mission. Support is spread over 5 years, including 2 Global Sports Goods Fairs.');
      },
      docs: () => [
        'Certificate of Incorporation with Constitutional Documents',
        'PAN and GST Registration',
        'Audited Financial Statements (last 3 years)',
        'Organisational Profile and Experience',
        'Completion Certificates of Similar Projects',
        'Details of Ongoing Assignments',
        'Self-declaration of Not Being Blacklisted',
        'Board Resolution / Authorisation',
        'Technical Proposal and Implementation Schedule'
      ]
    }
  };

  const CHEVRON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

  /* ============================================================
     WORKFLOW ENGINE
     Department receives and scrutinises applications; the relevant
     Sub-Evaluation Committee appraises; the AMC approves and issues
     the Sanction Order. Two standing Sub-Evaluation Committees are
     applied scheme-wide: an Incentives Sub-Evaluation Committee and
     an Interventions Sub-Evaluation Committee.
     ============================================================ */
  const OFFICIAL_ROLES = {
    department: { label: 'Department Officer', desc: 'Receives and scrutinises applications on behalf of the Department, then forwards complete applications for recommendation.', stage: 'department_scrutiny' },
    sec_incentives: { label: 'Sub-Evaluation Committee', desc: 'The standing committee of the AMC: examines proposals, applications and claims under every Sub-component, and recommends them to the AMC.', stage: 'sec_appraisal', group: null },
    amc: { label: 'Approval & Monitoring Committee (AMC)', desc: 'Chaired by the Secretary, Department of Sports. Takes the final decision and issues the Sanction Order.', stage: 'amc_review' }
  };

  // Exact committee name used in that component's own Operational Guidelines
  const COMMITTEE_LABEL = {
    '1.2': 'Sub-Evaluation Committee',
    '1.1': 'Appraisal',
    '1.3': 'Appraisal',
    '1.4': 'Appraisal',
    '2.1': 'Sub-Evaluation Committee',
    '2.2': 'Appraisal',
    '2.3': 'Sub-Evaluation Committee',
    '2.4': 'Sub-Evaluation Committee',
  };

  // SLA figures only where explicitly stated in that component's OG (Anchor Investment Support, paras 22.3 / 23.1 / 25.1). Left unset elsewhere rather than assumed.
  const COMPONENT_SLA = {
    '1.2': { deficiencyDays: 30, appraisalDays: 30, amcDays: 15 }
  };

  const STAGE_LABEL = {
    department_scrutiny: 'With Department · Scrutiny',
    sec_appraisal: 'With Sub-Evaluation Committee',
    amc_review: 'With AMC · Final Decision',
    sanctioned: 'Sanctioned',
    rejected: 'Rejected'
  };

  function loadApps() { try { return JSON.parse(localStorage.getItem('cipsApplications') || '[]'); } catch (e) { return []; } }
  function saveApps(apps) { try { localStorage.setItem('cipsApplications', JSON.stringify(apps)); } catch (e) {} }
  function loadOfficials() { try { return JSON.parse(localStorage.getItem('cipsOfficials') || '[]'); } catch (e) { return []; } }
  function saveOfficials(list) { try { localStorage.setItem('cipsOfficials', JSON.stringify(list)); } catch (e) {} }

  function nextAppId(code) {
    if (window.SGMS) return SGMS.nextAppId(code);                /* only the portal gives out numbers; '' when none came */
    const apps = loadApps();
    const prefix = `KISM-${code}-`;
    let max = 0;
    apps.forEach(a => {
      const id = String(a && a.id || '');
      if (!id.startsWith(prefix)) return;
      const n = parseInt(id.slice(prefix.length), 10);
      if (Number.isFinite(n) && n > max) max = n;
    });
    return `${prefix}${String(max + 1).padStart(4, '0')}`;
  }

  /* A provisional reference is generated when the applicant enters the flow,
     kept stable across steps and used as the final reference on submission. */
  let currentAppRef = null;
  function ensureAppRef(code) {
    if (!currentAppRef || !currentAppRef.startsWith(`KISM-${code}-`)) {
      currentAppRef = nextAppId(code);
    }
    const banner = document.getElementById('appRefBanner');
    const value = document.getElementById('appRefValue');
    if (banner && value) {
      value.textContent = currentAppRef;
      banner.hidden = false;
    }
    return currentAppRef;
  }
  function clearAppRef() {
    currentAppRef = null;
    const banner = document.getElementById('appRefBanner');
    if (banner) banner.hidden = true;
  }

  function addHistory(app, actorLabel, action, remarks, role) {
    app.history.push({ actor: actorLabel, role: role || null, action, remarks: remarks || '', at: new Date().toISOString() });
  }

  function routeToRole(app) {
    if (app.stage === 'department_scrutiny') return 'department';
    if (app.stage === 'sec_appraisal') return 'sec_incentives';
    if (app.stage === 'amc_review') return 'amc';
    return null;
  }

  function renderSchemeCards() {
    Object.entries(COMPONENTS).forEach(([code, c]) => {
      const isIncentive = code.startsWith('1');
      const card = document.createElement('article');
      card.className = 'scheme-card' + (isIncentive ? '' : ' scheme-card--intervention');
      card.id = 'card-' + code;
      card.innerHTML = `
        <div class="scheme-card__top">
          <span class="scheme-card__icon">${isIncentive ? ICONS.incentive : ICONS.intervention}</span>
          <span class="scheme-card__top-right"><span class="code">${code}</span></span>
        </div>
        <h3><a onclick="openScheme('${code}')">${c.title}</a></h3>
        <p class="scheme-card__overview">${c.overview}</p>
        <div class="scheme-card__body">
          <div class="scheme-card__label">Eligibility Criteria</div>
          <ul>${c.eligibility.map(e => `<li>${e}</li>`).join('')}</ul>
          <div class="scheme-card__label">Process to Apply</div>
          <ol>${c.process.map(p => `<li>${p}</li>`).join('')}</ol>
        </div>
        <button class="toggle" aria-label="Show eligibility and process for ${c.title}" aria-expanded="false" onclick="toggleCard(this); this.setAttribute('aria-expanded', this.classList.contains('open'))">${CHEVRON}</button>
        <div class="scheme-card__foot">
          <span class="scheme-card__outlay">Outlay <strong>${c.outlay}</strong></span>
          <span class="scheme-card__foot-actions"><a class="scheme-card__more" onclick="openScheme('${code}')" aria-label="Details of ${c.title}">Details</a><button class="btn btn--solid btn--sm scheme-card__apply" onclick="startApplication('${code}')">Apply</button></span>
        </div>`;
      document.getElementById(isIncentive ? 'incentiveCards' : 'interventionCards').appendChild(card);
    });
    updateClipping();
  }

  function renderComponentLinks(incentiveId, interventionId, onSelect) {
    const incEl = document.getElementById(incentiveId);
    const intEl = document.getElementById(interventionId);
    if (!incEl || !intEl) return;
    Object.entries(COMPONENTS).forEach(([code, c]) => {
      const isIncentive = code.startsWith('1');
      const a = document.createElement('a');
      a.innerHTML = `<span class="code">${code}</span><span>${c.title}</span>`;
      a.onclick = () => onSelect(code);
      (isIncentive ? incEl : intEl).appendChild(a);
    });
  }

  /* Download URLs sequential helper */
  if (!window.downloadUrls) {
    window.downloadUrls = function(urls, delay = 250) {
      if (!urls || !urls.length) { if (typeof toast === 'function') toast('No files selected for download.'); return; }
      if (typeof toast === 'function') toast(`Downloading ${urls.length} file${urls.length > 1 ? 's' : ''}…`);
      urls.forEach((url, idx) => {
        setTimeout(() => {
          const a = document.createElement('a');
          a.href = encodeURI(url);
          a.target = '_blank';
          a.rel = 'noopener';
          a.download = '';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }, idx * delay);
      });
    };
  }

  function renderGuidelinesList() {
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const listInc = document.getElementById('guidelinesIncentives');
    const listInt = document.getElementById('guidelinesInterventions');
    if (listInc) listInc.innerHTML = '';
    if (listInt) listInt.innerHTML = '';

    const sourceData = (window.CIPS_REV || window.ANNEX_DATA || (typeof ANNEX_DATA !== 'undefined' ? ANNEX_DATA : null));

    Object.entries(COMPONENTS).forEach(([code, c]) => {
      const isIncentive = code.startsWith('1');
      const card = document.createElement('div');
      card.className = 'guidelines__card';
      const href = encodeURI('OG/' + c.guideline.file);
      const og = (typeof OG_DATA !== 'undefined' && OG_DATA[code]) ? OG_DATA[code] : null;
      const revData = window.CIPS_REV && window.CIPS_REV[code];
      const outlayBadge = revData ? (c.outlay || 'As per Guidelines') : (og ? og.outlay : c.outlay);
      const canApply = !(code === '2.4' && revData);

      /* Build annexure download links from sourceData if available */
      const annexData = sourceData && sourceData[code] ? sourceData[code] : null;
      let annexHtml = '';
      if (annexData && annexData.annex && annexData.annex.length) {
        annexHtml = `<div class="guidelines__annexures" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line)">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
            <strong style="font-size:13px;color:var(--ink)">Prescribed Formats &amp; Annexures (${annexData.annex.length})</strong>
            <div style="display:flex;gap:8px;align-items:center">
              <label style="font-size:12px;cursor:pointer;color:var(--navy-900);font-weight:600"><input type="checkbox" class="annex-select-all" data-code="${code}" onchange="toggleAllAnnex(this, '${code}')" style="margin-right:4px;vertical-align:middle"> Select All</label>
              <button type="button" class="btn btn--outline btn--xs" onclick="downloadSelectedAnnex('${code}')" title="Download selected annexures">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:middle;margin-right:3px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                Download Selected
              </button>
            </div>
          </div>
          ${annexData.annex.map(a => `<label class="doc-check annex-item" style="display:flex;align-items:center;gap:8px;padding:6px 4px;border-bottom:1px solid var(--line);font-size:13.5px;cursor:pointer">
            <input type="checkbox" class="annex-cb" data-code="${code}" data-file="${esc(a.file)}" data-title="${esc(a.title)}" style="flex-shrink:0">
            <span style="flex:1;min-width:0"><strong>Annexure ${esc(a.id)}</strong> – ${esc(a.title)}</span>
            <a href="${encodeURI(a.file)}" target="_blank" rel="noopener" class="btn btn--ghost btn--xs ext" style="flex-shrink:0" title="Download PDF" onclick="event.stopPropagation()">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              PDF
            </a>
          </label>`).join('')}
        </div>`;
      }

      /* Revised PDF link (if revised OG exists) */
      const revisedPdf = annexData && annexData.pdf ? encodeURI(annexData.pdf) : null;

      card.innerHTML = `
        <div class="guidelines__card-top">
          <div class="guidelines__card-left">
            <span class="code" style="background:var(--navy-700);color:#fff;padding:2px 8px">${code}</span>
            <h3 class="guidelines__card-title">${c.title}</h3>
          </div>
          <span class="tag tag--navy">Outlay: ${outlayBadge}</span>
        </div>
        <p class="guidelines__card-desc">${c.overview}</p>
        <div class="guidelines__card-meta">
          <span><strong>Key Criterion:</strong> ${c.eligibility[0]}</span>
          <span><strong>Official Reference:</strong> MYAS-KISGMS-2026</span>
        </div>
        <label class="doc-check gl-item" style="display:flex;align-items:center;gap:8px;padding:8px 12px;margin:12px 0 8px;background:#f8fafc;border:1px solid var(--line);border-radius:6px;font-size:13px;cursor:pointer;color:var(--navy-900)">
          <input type="checkbox" class="annex-cb gl-pdf-cb" data-code="${code}" data-file="${revisedPdf || href}" data-title="${esc(c.title)} - Operational Guidelines" style="width:16px;height:16px;margin:0;flex-shrink:0">
          <span style="flex:1"><strong>Operational Guidelines (${c.guideline.type})</strong> · Full Official Document</span>
        </label>
        <div class="guidelines__card-actions">
          <button type="button" class="btn btn--solid btn--sm" onclick="openOgReader('${code}')">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="vertical-align:middle;margin-right:4px"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
            Read Online
          </button>
          <a class="btn btn--outline btn--sm ext" href="${revisedPdf || href}" target="_blank" rel="noopener" download aria-label="Download PDF: ${c.title} - Operational Guidelines">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:middle;margin-right:3px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Download PDF
          </a>
          ${canApply ? `<button type="button" class="btn btn--ghost btn--sm" onclick="startApplication('${code}')">
            Apply Now &rarr;
          </button>` : ''}
        </div>
        ${annexHtml}`;

      const targetList = isIncentive ? listInc : listInt;
      if (targetList) targetList.appendChild(card);
    });
  }
  window.renderGuidelinesList = renderGuidelinesList;

  /* Select/deselect all annexure checkboxes for a component */
  window.toggleAllAnnex = function(masterCb, code) {
    document.querySelectorAll(`.annex-cb[data-code="${code}"]`).forEach(cb => { cb.checked = masterCb.checked; });
  };

  /* Select/deselect all annexure checkboxes across all components */
  window.toggleMasterGuidelines = function(masterCb) {
    document.querySelectorAll('.annex-cb, .annex-select-all').forEach(cb => { cb.checked = masterCb.checked; });
  };

  /* Download selected annexures */
  window.downloadSelectedAnnex = function(code) {
    const selected = [...document.querySelectorAll(`.annex-cb[data-code="${code}"]:checked`)];
    if (!selected.length) { if (typeof toast === 'function') toast('Please select at least one annexure to download.'); return; }
    window.downloadUrls(selected.map(cb => cb.dataset.file).filter(Boolean));
  };

  /* Download all Annexures across all Sub-components */
  window.downloadAllAnnexures = function() {
    const source = (window.CIPS_REV || window.ANNEX_DATA || (typeof ANNEX_DATA !== 'undefined' ? ANNEX_DATA : null));
    if (!source) return;
    const urls = [];
    Object.values(source).forEach(item => {
      (item.annex || []).forEach(a => { if (a.file) urls.push(a.file); });
    });
    window.downloadUrls(urls);
  };

  /* Download all selected guidelines and annexures */
  window.downloadSelectedGuidelinesAndAnnexures = function() {
    const selected = [...document.querySelectorAll('.annex-cb:checked')];
    if (!selected.length) { if (typeof toast === 'function') toast('Please select at least one guideline or annexure to download.'); return; }
    const urls = selected.map(cb => cb.dataset.file).filter(Boolean);
    window.downloadUrls(urls);
  };
  document.addEventListener('change', e => {
    if (e.target.classList && (e.target.classList.contains('annex-cb') || e.target.classList.contains('annex-select-all') || e.target.id === 'glSelectAllMaster')) {
      window.syncGuidelineCheckboxState();
    }
    if (e.target.classList && (e.target.classList.contains('doc-format-cb') || e.target.id === 'docsSelectAllFormats')) {
      const master = document.getElementById('docsSelectAllFormats');
      const boxes = [...document.querySelectorAll('.doc-format-cb')];
      const checked = boxes.filter(cb => cb.checked).length;
      if (master) {
        master.checked = !!boxes.length && checked === boxes.length;
        master.indeterminate = checked > 0 && checked < boxes.length;
      }
    }
  });

  /* Keep the Select All controls in step with the individual checkboxes */
  window.syncGuidelineCheckboxState = function() {
    document.querySelectorAll('.annex-select-all').forEach(master => {
      const boxes = [...document.querySelectorAll(`.annex-cb[data-code="${master.dataset.code}"]`)];
      const checked = boxes.filter(cb => cb.checked).length;
      master.checked = !!boxes.length && checked === boxes.length;
      master.indeterminate = checked > 0 && checked < boxes.length;
    });
    const globalMaster = document.getElementById('glSelectAllMaster');
    if (globalMaster) {
      const boxes = [...document.querySelectorAll('.annex-cb')];
      const checked = boxes.filter(cb => cb.checked).length;
      globalMaster.checked = !!boxes.length && checked === boxes.length;
      globalMaster.indeterminate = checked > 0 && checked < boxes.length;
    }
  };

  /* Download all Operational Guidelines PDFs */
  window.downloadAllGuidelines = function() {
    const source = (window.CIPS_REV || window.ANNEX_DATA || (typeof ANNEX_DATA !== 'undefined' ? ANNEX_DATA : null));
    const urls = [];
    Object.entries(COMPONENTS).forEach(([code, c]) => {
      const annexData = source && source[code];
      const href = annexData && annexData.pdf ? annexData.pdf : 'OG/' + c.guideline.file;
      urls.push(href);
    });
    window.downloadUrls(urls);
  };

  function scrollToGroup(id) {
    navigateTo('home');
    document.getElementById(id).scrollIntoView({ block: 'start' });
    document.getElementById('topbar').classList.remove('menu-open');
  }

  function scrollToCard(code) {
    navigateTo('home');
    document.getElementById('topbar').classList.remove('menu-open');
    const card = document.getElementById('card-' + code);
    card.scrollIntoView({ block: 'center' });
    card.classList.add('scheme-card--flash');
    setTimeout(() => card.classList.remove('scheme-card--flash'), 1200);
  }

  function updateClipping() {
    document.querySelectorAll('.scheme-card').forEach(card => {
      const body = card.querySelector('.scheme-card__body');
      const toggle = card.querySelector('.toggle');
      if (body.classList.contains('open')) return;
      const overflows = body.scrollHeight > body.clientHeight + 2;
      body.classList.toggle('clipped', overflows);
      toggle.hidden = !overflows;
    });
  }

  function toggleCard(btn) {
    const body = btn.previousElementSibling;
    const open = body.classList.toggle('open');
    body.classList.toggle('clipped', !open);
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-label', open ? 'Show less' : 'Show more');
  }

  function toggleSummaryEligibility() {
    document.getElementById('summaryEligibilityToggle').classList.toggle('open');
    document.getElementById('summaryEligibilityList').classList.toggle('open');
  }

  let currentSelectedComp = '1.2';
  let renderedDocs = '';
  let lastResult = null;

  /* Document importance ranking, shared with the revised-guidelines layer. */
  const docRank = name => {
    const s = String(name || '').toLowerCase();
    if (/(application form|proposal form|detailed project report|\bdpr\b|project proposal|project report|qualification criteria|reimbursement claim|integrity compliance|undertaking|declaration|self-certification|self-certified statement|board resolution|state government commitment|state commitment|state government undertaking|state government recommendation)/i.test(s)) return 1;
    if (/(incorporation|registration certificate|registration document|\bpan\b|\bgstn?\b|udyam|dpiit|memorandum|articles of association|shareholding|authorisation|authorization|audited|financial statement|annual report|balance sheet|net sales|turnover|auditor|cibil|defaulter|test report|product certificate|certificate|invoice|payment receipt|proof of payment|bank account|cancelled cheque|\bland\b|lease|ownership|possession|site map|cadastral|layout|geo-tag|approval|clearance|accreditation|\biso\b|\bbis\b|cost estimate|financing|means of finance|agreement|\bmou\b|\bmous\b|contract|insurance|hs classification|products to be manufactured|eligible products|investor or occupancy|demand evidence|compliance with financial rules)/i.test(s)) return 2;
    return 3;
  };
  const docRankBadge = rank => {
    const cls = rank === 1 ? 'doc-rank doc-rank--1' : rank === 2 ? 'doc-rank doc-rank--2' : 'doc-rank doc-rank--3';
    const txt = rank === 1 ? 'Rank 1 · Mandatory' : rank === 2 ? 'Rank 2 · Required' : 'Rank 3 · Supporting';
    return `<span class="${cls}">${txt}</span>`;
  };
  const docRankGroup = rank => rank === 1
    ? 'Rank 1 · Mandatory: application, project case and declarations'
    : rank === 2
      ? 'Rank 2 · Required: statutory, financial and eligibility evidence'
      : 'Rank 3 · Supporting: additional material';
  const docRankSorted = list => (list || []).slice().map((n, i) => ({ n, i, r: docRank(n) })).sort((a, b) => a.r - b.r || a.i - b.i).map(x => x.n);
  window.KISM_DOC_RANK = docRank;
  window.KISM_DOC_BADGE = docRankBadge;
  window.KISM_DOC_GROUP = docRankGroup;
  window.KISM_DOC_SORT = docRankSorted;

  function setFormComp(comp) {
    currentSelectedComp = comp;
    if (document.getElementById('view-apply').classList.contains('active')) ensureAppRef(comp);
    document.querySelectorAll('.radio-card').forEach(card => card.classList.remove('radio-card--selected'));
    const radioInput = document.getElementById('c' + comp.replace('.', '_'));
    radioInput.checked = true;
    radioInput.closest('.radio-card').classList.add('radio-card--selected');

    const c = COMPONENTS[comp];
    document.getElementById('summaryGroup').textContent = comp.startsWith('1') ? 'Incentives' : 'Interventions';
    document.getElementById('summaryName').textContent = c.title;
    document.getElementById('summaryOverview').textContent = c.overview;
    document.getElementById('summaryEligibilityList').innerHTML = c.eligibility.map(e => `<li>${e}</li>`).join('');
    document.getElementById('summaryEligibilityToggle').classList.remove('open');
    document.getElementById('summaryEligibilityList').classList.remove('open');
    document.getElementById('compTitle').textContent = c.title;
    document.getElementById('docsComp').textContent = c.title;
    document.getElementById('compFields').innerHTML = c.fields.map(f => {
      const id = 'f_' + f.id;
      const input = f.options
        ? `<select id="${id}" onchange="validateRuleLogic()">${f.options.map(o => `<option>${o}</option>`).join('')}</select>`
        : f.text ? `<input type="text" id="${id}" maxlength="200" autocomplete="off" placeholder="${escHtml(f.placeholder || '')}" oninput="validateRuleLogic()">`
        : `<input type="number" min="0" id="${id}" oninput="validateRuleLogic()">`;
      return `<div class="field"><label for="${id}">${f.label} *</label>${input}</div>`;
    }).join('');
    renderedDocs = '';
    validateRuleLogic();
  }

  function validateRuleLogic() {
    const c = COMPONENTS[currentSelectedComp];
    const v = {};
    c.fields.forEach(f => {
      const el = document.getElementById('f_' + f.id);
      v[f.id] = f.options || f.text ? el.value : parseFloat(el.value);
    });

    const r = c.check(v);
    lastResult = r;
    const box = document.getElementById('ruleResultBox');
    box.style.display = 'block';
    box.className = 'rule-validator rule-validator--' + r.status;
    document.getElementById('ruleResultTitle').textContent = r.title;
    document.getElementById('ruleResultDesc').textContent = r.desc;
    document.getElementById('btnStep2Next').disabled = r.status !== 'pass';

    const docs = c.docs(v);
    if (docs.join('|') !== renderedDocs) {
      renderedDocs = docs.join('|');
      let lastRank = 0, num = 0;
      document.getElementById('compDocs').innerHTML = docs.map(d => {
        const rank = docRank(d);
        const head = rank !== lastRank ? `<div class="doc-group-head" data-rank="${rank}">${docRankGroup(rank)}</div>` : '';
        lastRank = rank;
        num += 1;
        return `${head}<label class="doc-row" data-rank="${rank}">
          <span class="doc-row__num">${num}</span>
          ${docRankBadge(rank)}
          <span class="doc-row__name">${d}</span>
          <span class="doc-row__file"></span>
          <input type="file" accept=".pdf" onchange="docPicked(this)">
          <span class="doc-row__btn">Upload</span>
        </label>`;
      }).join('');
    }
  }

  function docPicked(input) {
    const row = input.closest('.doc-row');
    const file = input.files[0];
    row.classList.toggle('done', !!file);
    row.querySelector('.doc-row__file').textContent = file ? file.name : '';
    row.querySelector('.doc-row__btn').textContent = file ? 'Change' : 'Upload';
  }

  function startApplication(code) {
    if (session && session.role) { alert('Official accounts cannot submit applications.'); return; }
    navigateTo('apply');
    setFormComp(code);
    if (session && !session.role) document.getElementById('entityName').value = session.name;
    goToStep(2);
  }

  function goToStep(stepNum) {
    if (stepNum === 3 && !document.getElementById('entityName').value.trim()) {
      alert('Please enter the registered entity name.');
      document.getElementById('entityName').focus();
      return;
    }
    if (stepNum === 4) {
      const rows = document.querySelectorAll('#compDocs .doc-row');
      const done = document.querySelectorAll('#compDocs .doc-row.done').length;
      const otherRows = document.querySelectorAll('#otherDocsList .other-doc-row');
      const otherDone = [...otherRows].filter(r => {
        const inp = r.querySelector('input[type="file"]');
        return inp && inp.files && inp.files.length > 0;
      }).length;
      document.getElementById('revComp').textContent = COMPONENTS[currentSelectedComp].title;
      document.getElementById('revEntity').textContent = document.getElementById('entityName').value.trim();
      document.getElementById('revElig').textContent = lastResult ? lastResult.title : '';
      document.getElementById('revDocs').textContent = `${done} of ${rows.length} mandatory documents${otherDone ? ` · ${otherDone} other supporting documents attached` : ''}`;
      const revRef = document.getElementById('revRef');
      if (revRef) revRef.innerHTML = `<code style="font-weight:700;color:var(--navy-900)">${escHtml(ensureAppRef(currentSelectedComp))}</code> <span style="color:var(--muted);font-size:12.5px">Provisional; confirmed on submission</span>`;
    }
    document.querySelectorAll('.step-panel').forEach(p => p.hidden = p.dataset.step != stepNum);
    document.querySelectorAll('.stepper .step').forEach((s, i) => {
      s.classList.toggle('step--completed', i + 1 < stepNum);
      s.classList.toggle('step--active', i + 1 === stepNum);
      s.querySelector('.step__circle').textContent = i + 1 < stepNum ? '✓' : i + 1;
    });
    window.scrollTo({ top: 0 });
  }

  window.addOtherDocRow = function () {
    const list = document.getElementById('otherDocsList');
    if (!list) return;
    const row = document.createElement('div');
    row.className = 'other-doc-row';
    row.style = 'display:flex;align-items:center;gap:12px;padding:10px 14px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;flex-wrap:wrap';
    row.innerHTML = `
      <input type="text" class="other-doc-title" placeholder="Document title / description (e.g. Technical Certificate)" style="flex:2;min-width:200px;padding:8px 10px;border:1px solid var(--line);border-radius:4px" required>
      <input type="file" accept=".pdf,.png,.jpg,.jpeg" onchange="window.otherDocPicked(this)" style="flex:2;min-width:200px">
      <span class="other-doc-status" style="font-size:12.5px;color:var(--muted)"></span>
      <button type="button" class="btn btn--ghost btn--xs" onclick="this.closest('.other-doc-row').remove();" style="color:var(--red);border-color:var(--red)">Remove</button>
    `;
    list.appendChild(row);
  };
  window.otherDocPicked = function (inp) {
    const row = inp.closest('.other-doc-row');
    const file = inp.files[0];
    const status = row.querySelector('.other-doc-status');
    if (status) status.textContent = file ? file.name : '';
  };

  const AMOUNT_FIELD = { '1.2': ['invest', '₹ Cr'], '1.3': ['invest', '₹ Cr'], '2.1': ['fee', '₹ lakh'], '2.2': ['cost', '₹ Cr'], '2.3': ['ask', '₹ lakh'] };

  function submitFinalForm() {
    if (!document.getElementById('termsCheck').checked) {
      alert('Please accept the declaration before submitting.');
      return;
    }
    if (!session || session.role) {
      alert('Choose the Applicant demonstration role before submitting.');
      closeAppDetail();
      openLoginModal();
      return;
    }
    const code = currentSelectedComp;
    const c = COMPONENTS[code];
    const values = {};
    c.fields.forEach(f => {
      const el = document.getElementById('f_' + f.id);
      values[f.id] = f.options || f.text ? el.value : parseFloat(el.value);
    });
    const docs = [...document.querySelectorAll('#compDocs .doc-row')].map(row => ({
      name: row.querySelector('.doc-row__name').textContent,
      uploaded: row.classList.contains('done'),
      fileName: row.querySelector('.doc-row__file').textContent,
      flagged: false, comment: '', versions: []
    }));
    const otherDocs = [...document.querySelectorAll('#otherDocsList .other-doc-row')].map(row => {
      const titleInp = row.querySelector('.other-doc-title');
      const fileInp = row.querySelector('input[type="file"]');
      const file = fileInp && fileInp.files && fileInp.files[0];
      return {
        name: (titleInp && titleInp.value.trim()) || 'Other Supporting Document',
        uploaded: !!file,
        fileName: file ? file.name : '',
        isOther: true
      };
    }).filter(d => d.uploaded || d.name);
    const amountField = AMOUNT_FIELD[code];
    const appId = ensureAppRef(code);
    const app = {
      id: appId,
      refNo: appId,
      code, title: c.title,
      group: code.startsWith('1') ? 'incentives' : 'interventions',
      applicantEmail: session.email, applicantName: session.name,
      entityName: document.getElementById('entityName').value.trim(),
      values, eligibility: lastResult, docs, otherDocs,
      amount: amountField ? values[amountField[0]] : null,
      amountUnit: amountField ? amountField[1] : null,
      stage: 'department_scrutiny', deficiency: false, deficiencyRemarks: '',
      resubmitCount: 0,
      submittedAt: new Date().toISOString(),
      history: []
    };
    addHistory(app, app.applicantName, 'Application submitted', '', 'applicant');
    const apps = loadApps();
    apps.push(app);
    saveApps(apps);
    clearAppRef();
    alert(`Application submitted successfully.\nApplication Reference Number: ${app.id}\nIt is now under review.`);
    navigateTo('myapps');
  }

  function navigateTo(viewName) {
    /* a page chosen in the menu takes the place of an open application */
    if (document.getElementById('appDetailModal').classList.contains('open')) { window.__caseLeft = true; try { window.closeAppDetail(); } finally { window.__caseLeft = false; } }
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + viewName));
    document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('active', a.id === 'nav-' + viewName));
    document.getElementById('topbar').classList.remove('menu-open');
    if (viewName === 'home') updateClipping();
    if (viewName === 'apply') ensureAppRef(currentSelectedComp);
    if (viewName === 'myapps') renderMyApplications();
    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'guidelines' && typeof renderGuidelinesList === 'function') renderGuidelinesList();
    window.scrollTo({ top: 0 });
  }

  function goToSchemes() {
    navigateTo('home');
    document.getElementById('schemes').scrollIntoView();
  }

  function openGrievanceModal() {
    const tb = document.getElementById('topbar'); if (tb) tb.classList.remove('menu-open');
    if (typeof navigateTo === 'function') navigateTo('contact');
  }
  function closeGrievanceModal() {}
  function confirmGrievance() {}
  function showLegalInfo(title) { alert(`${title}: The Khelo India Sports Goods Manufacturing Scheme Portal operates under the guidelines of the Department of Sports, Ministry of Youth Affairs & Sports.`); }

  /* ---------- Login / Register / Session ---------- */
  let session = null;

  function openLoginModal() {
    document.getElementById('topbar').classList.remove('menu-open');
    document.getElementById('loginError').classList.remove('show');
    document.getElementById('loginModal').classList.add('open');
  }
  function closeLoginModal() { document.getElementById('loginModal').classList.remove('open'); }
  function openRegisterModal() {
    document.getElementById('topbar').classList.remove('menu-open');
    document.getElementById('registerError').classList.remove('show');
    document.getElementById('registerModal').classList.add('open');
  }
  function closeRegisterModal() { document.getElementById('registerModal').classList.remove('open'); }
  function switchToRegister() { closeLoginModal(); openRegisterModal(); }
  function switchToLogin() { closeRegisterModal(); openLoginModal(); }

  function setLoginTab(kind) {
    document.getElementById('loginKind').value = kind;
    document.getElementById('loginTabApplicant').classList.toggle('active', kind === 'applicant');
    document.getElementById('loginTabOfficial').classList.toggle('active', kind === 'official');
  }

  function setRegisterTab(kind) {
    document.getElementById('regKind').value = kind;
    document.getElementById('regTabApplicant').classList.toggle('active', kind === 'applicant');
    document.getElementById('regTabOfficial').classList.toggle('active', kind === 'official');
    document.getElementById('regMobileField').hidden = kind === 'official';
    document.getElementById('regMobile').required = kind === 'applicant';
    document.getElementById('regRoleField').hidden = kind === 'applicant';
  }

  function submitLogin(evt) {
    evt.preventDefault();
    const kind = document.getElementById('loginKind').value;
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const err = document.getElementById('loginError');

    if (kind === 'official') {
      const official = loadOfficials().find(o => o.email.toLowerCase() === email.toLowerCase() && o.password === password);
      if (!official) {
        err.textContent = 'No matching official account. Officials must register first (Register → Official tab).';
        err.classList.add('show');
        return false;
      }
      startSession(official.name, official.email, official.role);
    } else {
      if (!email || !password) {
        err.textContent = 'Enter your email/username and password.';
        err.classList.add('show');
        return false;
      }
      startSession(email.includes('@') ? email.split('@')[0] : email, email, null);
    }
    closeLoginModal();
    evt.target.reset();
    setLoginTab('applicant');
    return false;
  }

  function submitRegister(evt) {
    evt.preventDefault();
    const kind = document.getElementById('regKind').value;
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const err = document.getElementById('registerError');

    if (kind === 'official') {
      const role = document.getElementById('regRole').value;
      if (!name || !email || password.length < 6) {
        err.textContent = 'Enter a valid name, email and a password of at least 6 characters.';
        err.classList.add('show');
        return false;
      }
      const officials = loadOfficials();
      if (officials.some(o => o.email.toLowerCase() === email.toLowerCase())) {
        err.textContent = 'An official account already exists for this email · log in instead.';
        err.classList.add('show');
        return false;
      }
      officials.push({ name, email, password, role });
      saveOfficials(officials);
      startSession(name, email, role);
      closeRegisterModal();
      evt.target.reset();
      setRegisterTab('applicant');
      alert(`Official account created as ${OFFICIAL_ROLES[role].label}. You are now logged in.`);
      return false;
    }

    const mobile = document.getElementById('regMobile').value.trim();
    if (!name || !email || !/^[0-9]{10}$/.test(mobile) || password.length < 6) {
      err.textContent = 'Enter a valid name, email, 10-digit mobile number, and a password of at least 6 characters.';
      err.classList.add('show');
      return false;
    }
    startSession(name, email, null);
    closeRegisterModal();
    evt.target.reset();
    setRegisterTab('applicant');
    alert('Registration successful. You are now logged in.');
    return false;
  }

  function startSession(name, email, role) {
    if (window.SGMS && !window.SGMS.assume(name, email, role)) return;
    session = { name, email, role };
    const label = role ? `${name} · ${OFFICIAL_ROLES[role].label}` : name;
    document.getElementById('sessionName').textContent = 'Welcome, ' + label;
    document.getElementById('sessionInfo').style.display = 'flex';
    document.getElementById('btnLogin').style.display = 'none';
    document.getElementById('btnRegister').style.display = 'none';
    document.getElementById('nav-myapps').hidden = !!role;
    document.getElementById('nav-dashboard').hidden = !role;
    document.body.classList.toggle('role-official', !!role);
    // Officials have no use for the applicant-facing Apply/FAQs/Grievances pages -
    // their landing page is the Dashboard (applications + KPIs), per the OG-defined
    // scrutiny/appraisal/approval hierarchy each role sits in.
    if (role) navigateTo('dashboard');
  }

  function goHome() {
    navigateTo('home');
  }

  function logout() {
    if (window.SGMS) window.SGMS.loggedOut();
    session = null;
    document.getElementById('sessionInfo').style.display = 'none';
    document.getElementById('btnLogin').style.display = '';
    document.getElementById('btnRegister').style.display = '';
    document.getElementById('nav-myapps').hidden = true;
    document.getElementById('nav-dashboard').hidden = true;
    document.body.classList.remove('role-official');
    if (typeof updateDemoStrip === 'function') updateDemoStrip();
    document.querySelectorAll('.v2-who-line').forEach(el => el.remove());
    navigateTo('home');
  }

  /* ---------- Applicant tracker & Official dashboard ---------- */
  let activeAppId = null;

  function fmtDate(iso) {
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function currentHolderLabel(app) {
    const off = typeof session !== 'undefined' && session && session.role;
    if (app.stage === 'department_scrutiny') return off ? 'the PMA (Scrutiny)' : 'the Department';
    if (app.stage === 'sec_appraisal') return off ? 'the PMA (Recommendation)' : `the ${COMMITTEE_LABEL[app.code]}`;
    if (app.stage === 'amc_review') return off ? 'the Department of Sports (Decision)' : 'the AMC';
    return '';
  }

  function timelineRowHtml(h) {
    return `<div class="timeline-row"><div class="timeline-row__dot"></div><div class="timeline-row__body"><strong>${escHtml(h.action)}</strong> · ${escHtml(h.actor)}<span>${new Date(h.at).toLocaleString('en-IN')}${h.remarks ? ' · ' + escHtml(h.remarks) : ''}</span></div></div>`;
  }

  function stageBadgeHtml(app) {
    const badgeClass = app.deficiency ? 'stage-badge--deficiency' : 'stage-badge--' + app.stage;
    const badgeText = app.deficiency ? 'Deficiency · Action Needed' : STAGE_LABEL[app.stage];
    return `<span class="stage-badge ${badgeClass}">${badgeText}</span>`;
  }

  function renderMyApplications() {
    const list = document.getElementById('myappsList');
    const empty = document.getElementById('myappsEmpty');
    list.innerHTML = '';
    if (!session || session.role) {
      empty.hidden = false;
      empty.innerHTML = 'Choose the Applicant demonstration role (Switch role) to see applications.';
      return;
    }
    const mine = loadApps().filter(a => a.applicantEmail === session.email)
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    empty.hidden = mine.length > 0;
    empty.innerHTML = 'You have not submitted any applications yet. Use <strong>Start a new application</strong> above, or <a onclick="navigateTo(\'track\')">track an existing application</a>.';
    mine.forEach(app => {
      const holder = currentHolderLabel(app);
      const card = document.createElement('div');
      card.className = 'myapps__card';
      card.innerHTML = `
        <div class="myapps__card-head">
          <span class="myapps__card-id">${app.id}</span>
          ${stageBadgeHtml(app)}
        </div>
        <h2>${app.title}</h2>
        <p class="myapps__card-meta">Submitted ${fmtDate(app.submittedAt)}${holder ? ' · Currently with ' + holder : ''}</p>
        ${app.deficiency ? `<div class="deficiency-box"><p>${escHtml(app.deficiencyRemarks) || 'One or more documents need your attention.'}</p><button class="btn btn--solid" onclick="openAppDetail('${app.id}')">View &amp; Respond</button><p class="resub-limit-note">Resubmissions used: ${app.resubmitCount || 0} of 2</p></div>` : ''}
        ${!app.deficiency && app.stage === 'sanctioned' ? `<div class="approved-box"><p>Your application has been approved. The ${app.code === '1.2' ? 'Approval Letter' : 'Sanction Order'} will be issued soon.</p></div>` : ''}
        <div class="myapps__timeline">${app.history.slice(-2).reverse().map(timelineRowHtml).join('')}</div>
        <a class="switch-link" style="display:inline-block;margin-top:10px;" onclick="openAppDetail('${app.id}')">View full history →</a>`;
      list.appendChild(card);
    });
  }

  // A deficiency may be raised at the whole-application level (general
  // remarks) and/or against individual documents (Chapter 5.3/5.4 of the
  // BRD). app.deficiency stays true while either kind is still open.
  function recomputeDeficiency(app) {
    app.deficiency = !!app.deficiencyRemarks || app.docs.some(d => d.flagged);
  }

  // An applicant may resubmit / respond to a deficiency a maximum of 2
  // times per application; the count is shared across general and
  // document-level resubmissions.
  function canResubmit(app) {
    return (app.resubmitCount || 0) < 2;
  }

  function resubmitApplication(id) {
    const apps = loadApps();
    const app = apps.find(a => a.id === id);
    if (!app) return;
    if (!canResubmit(app)) { alert('Maximum of 2 resubmissions has already been used for this application.'); return; }
    app.resubmitCount = (app.resubmitCount || 0) + 1;
    addHistory(app, app.applicantName, `Applicant resubmitted (${app.resubmitCount}/2)`, app.deficiencyRemarks ? 'Responding to: ' + app.deficiencyRemarks : '', 'applicant');
    app.deficiencyRemarks = '';
    recomputeDeficiency(app);
    saveApps(apps);
    renderMyApplications();
    closeAppDetail();
    alert('Resubmitted. Your application is back in the queue at the same stage.');
  }

  // ---- Document-level deficiency: official side ----
  function toggleDocFlagBox(idx) {
    const box = document.getElementById('docFlagBox' + idx);
    if (box) box.hidden = !box.hidden;
  }

  function confirmDocFlag(appId, idx) {
    const textarea = document.getElementById('docFlagComment' + idx);
    const comment = textarea.value.trim();
    if (!comment) { alert('Enter a comment describing the issue with this document.'); return; }
    const apps = loadApps();
    const app = apps.find(a => a.id === appId);
    if (!app) return;
    const doc = app.docs[idx];
    doc.flagged = true;
    doc.comment = comment;
    recomputeDeficiency(app);
    addHistory(app, session.name, `Document marked for resubmission: ${doc.name}`, comment, session.role);
    saveApps(apps);
    closeAppDetail();
    renderDashboard();
  }

  // ---- Document-level deficiency: applicant side ----
  function stageDocReplacement(input, idx) {
    const row = input.closest('.doc-resub-row');
    const file = input.files[0];
    row.querySelector('.doc-resub-file').textContent = file ? file.name : '';
    row.dataset.staged = file ? file.name : '';
  }

  function submitDocResponse(appId) {
    const apps = loadApps();
    const app = apps.find(a => a.id === appId);
    if (!app) return;
    if (!canResubmit(app)) { alert('Maximum of 2 resubmissions has already been used for this application.'); return; }
    const flaggedIdx = app.docs.map((d, i) => d.flagged ? i : -1).filter(i => i >= 0);
    const rows = flaggedIdx.map(i => document.querySelector(`.doc-resub-row[data-idx="${i}"]`));
    if (rows.some(r => !r || !r.dataset.staged)) {
      alert('Please upload a replacement file for every flagged document before submitting.');
      return;
    }
    flaggedIdx.forEach((i, n) => {
      const d = app.docs[i];
      d.versions = d.versions || [];
      d.versions.push({ fileName: d.fileName, size: d.size, key: d.key, replacedAt: new Date().toISOString() });
      d.fileName = rows[n].dataset.staged;
      { const inp = rows[n].querySelector('input[type=file]'); d.key = (inp && inp.dataset.v3key) || ''; d.size = inp && inp.dataset.v3size ? +inp.dataset.v3size : undefined; }
      d.uploaded = true;
      d.flagged = false;
    });
    app.resubmitCount = (app.resubmitCount || 0) + 1;
    const respondedDocs = flaggedIdx.map(i => app.docs[i].name).join(', ');
    addHistory(app, app.applicantName, `Applicant resubmitted documents (${app.resubmitCount}/2)`, respondedDocs, 'applicant');
    app.deficiencyRemarks = '';
    recomputeDeficiency(app);
    saveApps(apps);
    renderMyApplications();
    closeAppDetail();
    alert('Resubmitted. Your application is back in the queue at the same stage.');
  }

  // KPIs are scoped to each authority's own place in the approval hierarchy
  // (Department scrutiny -> Sub-Evaluation Committee appraisal -> AMC decision), so
  // every dashboard shows both this authority's pending workload and how many
  // applications it has moved forward to the next stage.
  function computeKpis(role, apps, myQueue) {
    const mineHistory = apps.flatMap(a => a.history.filter(h => h.role === role));
    if (role === 'department') {
      return [
        { label: 'In my queue', value: myQueue.length },
        { label: 'Awaiting applicant response', value: apps.filter(a => a.deficiency && routeToRole(a) === 'department').length },
        { label: 'Forwarded for recommendation', value: apps.filter(a => a.stage !== 'department_scrutiny').length },
        { label: 'Total applications received', value: apps.length },
        { label: 'Actions taken by me', value: mineHistory.length }
      ];
    }
    if (role === 'amc') {
      return [
        { label: 'In my queue · final decision', value: myQueue.length },
        { label: 'Sanctioned', value: apps.filter(a => a.stage === 'sanctioned').length },
        { label: 'Rejected', value: apps.filter(a => a.stage === 'rejected').length },
        { label: 'Returned to committee', value: apps.filter(a => a.history.some(h => h.role === 'amc' && h.action.startsWith('Returned to'))).length },
        { label: 'Actions taken by me', value: mineHistory.length }
      ];
    }
    const groupApps = apps.filter(a => (!OFFICIAL_ROLES[role].group || a.group === OFFICIAL_ROLES[role].group));
    return [
      { label: 'In my queue', value: myQueue.length },
      { label: 'Awaiting applicant response', value: groupApps.filter(a => a.deficiency).length },
      { label: 'Recommended to AMC', value: groupApps.filter(a => ['amc_review', 'sanctioned', 'rejected'].includes(a.stage)).length },
      { label: 'Total in this pillar', value: groupApps.length },
      { label: 'Actions taken by me', value: mineHistory.length }
    ];
  }

  function renderDashboard() {
    if (!session || !session.role) { navigateTo('home'); return; }
    const role = OFFICIAL_ROLES[session.role];
    document.getElementById('dashRoleTitle').textContent = role.label;
    document.getElementById('dashRoleDesc').textContent = role.desc;

    const apps = loadApps();
    const myQueue = apps.filter(a => !['sanctioned', 'rejected'].includes(a.stage) && !a.deficiency && routeToRole(a) === session.role);

    document.getElementById('dashKpis').innerHTML = computeKpis(session.role, apps, myQueue)
      .map(k => `<div class="dash__kpi"><div class="dash__kpi-value">${k.value}</div><div class="dash__kpi-label">${k.label}</div></div>`).join('');

    const body = document.getElementById('dashQueueBody');
    const emptyEl = document.getElementById('dashQueueEmpty');
    body.innerHTML = '';
    emptyEl.hidden = myQueue.length > 0;
    myQueue.sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt)).forEach(app => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${app.id}</td><td>${app.title}</td><td>${escHtml(app.entityName)}</td><td>${fmtDate(app.submittedAt)}</td><td><button class="btn btn--outline" onclick="openAppDetail('${app.id}')">Review</button></td>`;
      body.appendChild(tr);
    });

    const allBody = document.getElementById('dashAllBody');
    const allEmpty = document.getElementById('dashAllEmpty');
    allBody.innerHTML = '';
    allEmpty.hidden = apps.length > 0;
    apps.slice().sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)).forEach(app => {
      const holder = app.deficiency ? 'Applicant (deficiency response pending)' : (currentHolderLabel(app) || '-');
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${app.id}</td><td>${app.title}</td><td>${escHtml(app.entityName)}</td><td>${fmtDate(app.submittedAt)}</td><td>${stageBadgeHtml(app)}</td><td>${holder}</td><td><button class="btn btn--outline" onclick="openAppDetail('${app.id}')">View</button></td>`;
      allBody.appendChild(tr);
    });
  }

  function actionButtonsHtml(app) {
    if (app.stage === 'department_scrutiny') {
      return `<button class="btn btn--solid" onclick="deptAct('${app.id}','forward')">Admit · Forward to Sub-Evaluation Committee</button>
              <button class="btn btn--outline" onclick="deptAct('${app.id}','deficiency')">Return for Rectification</button>
              <button class="btn btn--outline" onclick="deptAct('${app.id}','reject')">Reject: Mandatory Condition Not Met</button>`;
    }
    if (app.stage === 'sec_appraisal') {
      return `<label class="rec-kind" for="recKind">Recommendation <select id="recKind"><option value="approval">Approval</option><option value="conditions">Approval with conditions</option><option value="reject">Rejection</option></select></label>
              <button class="btn btn--solid" onclick="secAct('${app.id}','recommend')">Recommend to the Department</button>
              <button class="btn btn--outline" onclick="secAct('${app.id}','deficiency')">Return for Deficiency</button>`;
    }
    if (app.stage === 'amc_review') {
      return `<button class="btn btn--solid" onclick="amcAct('${app.id}','approve')">Approve</button>
              <button class="btn btn--outline" onclick="amcAct('${app.id}','approve_cond')">Approve with Conditions</button>
              <button class="btn btn--outline" onclick="amcAct('${app.id}','defer')">Defer for Information</button>
              <button class="btn btn--outline" onclick="amcAct('${app.id}','reject')">Reject</button>`;
    }
    return '';
  }

  function docsChecklistHtml(app, canFlag) {
    let out = app.docs.map((d, i) => `
      <div class="doc-check-row">
        <span>${d.uploaded ? '✓' : '-'} ${d.name}${d.fileName ? ' · ' + escHtml(d.fileName) : ''}</span>
        ${d.flagged ? `<span class="doc-flag-comment">Marked for resubmission: ${escHtml(d.comment)}</span>` : ''}
        ${canFlag && !d.flagged ? `
          <button type="button" class="btn btn--outline btn--xs" onclick="toggleDocFlagBox(${i})">Mark for Resubmission</button>
          <div class="doc-flag-box" id="docFlagBox${i}" hidden>
            <textarea id="docFlagComment${i}" placeholder="Describe the issue with this document" aria-label="Describe the issue with ${(window.v3StripRefs && window.v3StripRefs(d.name)) || d.name}"></textarea>
            <button type="button" class="btn btn--solid btn--xs" onclick="confirmDocFlag('${app.id}', ${i})">Mark this document</button>
          </div>` : ''}
      </div>`).join('');
    if (app.otherDocs && app.otherDocs.length) {
      out += `<div style="margin-top:14px;padding-top:10px;border-top:1px dashed var(--line);font-size:13px;font-weight:700;color:var(--navy-900)">Other Supporting Documents (${app.otherDocs.length}):</div>` +
        app.otherDocs.map(d => `
          <div class="doc-check-row" style="background:#f8fafc;border-left:3px solid var(--navy-700)">
            <span>📎 <strong${/\.(pdf|png|jpe?g)$/i.test(d.name) ? ' data-v3-typed="1" data-v3keep="1" data-v3-verbatim="1"' : ''}>${escHtml(d.name)}</strong>${d.fileName ? ' · ' + escHtml(d.fileName) : ''}</span>
          </div>`).join('');
    }
    return out;
  }

  function openAppDetail(id) {
    if (!session) return;
    activeAppId = id;
    const app = loadApps().find(a => a.id === id);
    if (!app) return;
    const c = COMPONENTS[app.code];

    document.getElementById('appDetailTitle').textContent = `${app.id} · ${app.title}`;
    document.getElementById('appDetailMeta').innerHTML = `${escHtml(app.entityName)} · Submitted ${fmtDate(app.submittedAt)} · ${window.v3Status(app)} · <button type="button" class="btn-link" onclick="openOgReader('${app.code}')" style="background:none;border:none;padding:0;color:var(--primary);font-weight:600;cursor:pointer;text-decoration:underline;font-size:inherit;">View Guidelines</button>`;
    document.getElementById('appDetailFields').innerHTML = window.v3Answers(app, c);
    document.getElementById('appDetailTimeline').innerHTML = app.history.slice().reverse().map(timelineRowHtml).join('');

    const actionEl = document.getElementById('appDetailAction');
    const isMyQueueItem = session.role && !app.deficiency && routeToRole(app) === session.role && !['sanctioned', 'rejected'].includes(app.stage);
    document.getElementById('appDetailDocs').innerHTML = docsChecklistHtml(app, isMyQueueItem && session.role !== 'amc');

    if (isMyQueueItem) {
      actionEl.innerHTML = `
        <label for="actionRemarks" class="form-label" style="display:block;font-weight:600;margin-bottom:6px;">Remarks</label>
        <textarea id="actionRemarks" placeholder="Add remarks (required when returning for deficiency, deferring or rejecting)"></textarea>
        <div class="actions" style="justify-content:flex-start;flex-wrap:wrap;">${actionButtonsHtml(app)}</div>`;
    } else if (!session.role && app.applicantEmail === session.email && app.deficiency) {
      const flaggedDocs = app.docs.map((d, i) => Object.assign({}, d, { idx: i })).filter(d => d.flagged);
      const atLimit = !canResubmit(app);
      let html = '';
      if (app.deficiencyRemarks) html += `<div class="deficiency-box"><p>${escHtml(app.deficiencyRemarks)}</p></div>`;
      flaggedDocs.forEach(d => {
        html += `
          <div class="doc-resub-row" data-idx="${d.idx}">
            <p><strong>${d.name}:</strong> ${escHtml(d.comment)}</p>
            <label class="doc-row">
              <span class="doc-row__num">${d.idx + 1}</span>
              <span class="doc-row__name">Upload corrected file</span>
              <span class="doc-row__file doc-resub-file"></span>
              <input type="file" accept=".pdf" onchange="stageDocReplacement(this, ${d.idx})">
              <span class="doc-row__btn">Upload</span>
            </label>
          </div>`;
      });
      html += `<p class="resub-limit-note">Resubmissions used: ${app.resubmitCount || 0} of 2</p>`;
      if (atLimit) {
        html += `<div class="deficiency-box"><p>Maximum resubmissions (2) reached for this application. Please await the reviewing authority’s decision.</p></div>`;
      } else if (flaggedDocs.length) {
        html += `<div class="actions" style="justify-content:flex-start;">
          <button class="btn btn--solid" onclick="submitDocResponse('${app.id}')">Submit Response</button></div>`;
      } else {
        html += `<div class="actions" style="justify-content:flex-start;">
          <button class="btn btn--solid" onclick="resubmitApplication('${app.id}')">I've addressed this · resubmit</button></div>`;
      }
      actionEl.innerHTML = html;
    } else if (!session.role && app.applicantEmail === session.email && app.stage === 'sanctioned') {
      actionEl.innerHTML = `<div class="approved-box"><p>Your application has been approved.</p></div>`;
    } else {
      actionEl.innerHTML = '';
    }
    /* the application is a page: the list behind it is hidden, and the page starts at its top; an application drawn
       again (a document marked, a step saved) stays where it was */
    const page = document.getElementById('appDetailModal'), was = page.classList.contains('open');
    if (!was) listAt = window.scrollY;
    const other = !was || page.dataset.app !== id;
    page.dataset.app = id;
    page.classList.add('open');
    if (other) window.scrollTo({ top: 0, behavior: 'instant' });
  }

  let listAt = 0;
  function closeAppDetail() {
    const page = document.getElementById('appDetailModal'), was = page.classList.contains('open');
    page.classList.remove('open');
    activeAppId = null;
    document.body.classList.remove('ks-open');                   /* the list is there again, at its full height, before the page goes back to its place */
    if (was) window.scrollTo({ top: listAt, behavior: 'instant' });
  }

  function deptAct(id, action) {
    const remarks = document.getElementById('actionRemarks').value.trim();
    if (action === 'deficiency' && !remarks) { alert('Add remarks describing the deficiency.'); return; }
    const apps = loadApps();
    const app = apps.find(a => a.id === id);
    if (action === 'reject' && !remarks) { alert('Add remarks naming the mandatory condition that is not met.'); return; }
    if (action === 'forward') {
      app.stage = 'sec_appraisal';
      addHistory(app, session.name, `Scrutiny complete · forwarded to ${COMMITTEE_LABEL[app.code]}`, remarks, 'department');
    } else if (action === 'reject') {
      app.stage = 'rejected';
      addHistory(app, session.name, 'Rejected at preliminary scrutiny: a mandatory condition is not met', remarks, 'department');
    } else {
      app.deficiency = true;
      app.deficiencyRemarks = remarks;
      addHistory(app, session.name, 'Returned for deficiency (Department scrutiny)', remarks, 'department');
    }
    saveApps(apps);
    closeAppDetail();
    renderDashboard();
  }

  function secAct(id, action) {
    const remarks = document.getElementById('actionRemarks').value.trim();
    if (action === 'deficiency' && !remarks) { alert('Add remarks describing the deficiency.'); return; }
    const apps = loadApps();
    const app = apps.find(a => a.id === id);
    const label = OFFICIAL_ROLES[session.role].label;
    if (action === 'recommend') {
      const kind = (document.getElementById('recKind') || {}).value || 'approval';
      if (kind !== 'approval' && !remarks) { alert('Add remarks: the conditions, the information needed or the reasons.'); return; }
      app.stage = 'amc_review';
      app.recKind = kind;
      addHistory(app, session.name, `Appraisal complete · recommended to AMC: ${{ approval: 'approval', conditions: 'approval with conditions', defer: 'deferment pending information', reject: 'rejection' }[kind]}`, remarks, session.role);
    } else {
      app.deficiency = true;
      app.deficiencyRemarks = remarks;
      addHistory(app, session.name, `Returned for deficiency (${label})`, remarks, session.role);
    }
    saveApps(apps);
    closeAppDetail();
    renderDashboard();
  }

  function amcAct(id, action) {
    const remarks = document.getElementById('actionRemarks').value.trim();
    if (action !== 'approve' && !remarks) { alert('Add remarks for this decision.'); return; }
    const apps = loadApps();
    const app = apps.find(a => a.id === id);
    if (action === 'approve' || action === 'approve_cond') {
      if (action === 'approve_cond' && !remarks) { alert('Add the conditions of approval.'); return; }
      app.stage = 'sanctioned';
      const doc = app.code === '1.2' || app.code === '1.1' ? 'Approval Letter' : app.code === '2.1' ? 'Sanction Letter' : 'Sanction Order';
      addHistory(app, session.name, action === 'approve_cond' ? `AMC approved with conditions · the Department to issue the ${doc}` : `AMC approved · the Department to issue the ${doc}`, remarks, 'amc');
    } else if (action === 'defer') {
      app.deferredAt = new Date().toISOString();
      addHistory(app, session.name, 'AMC deferred the decision pending information', remarks, 'amc');
    } else if (action === 'return') {
      app.stage = 'sec_appraisal';
      addHistory(app, session.name, `Returned to ${COMMITTEE_LABEL[app.code]} by AMC`, remarks, 'amc');
    } else {
      app.stage = 'rejected';
      addHistory(app, session.name, 'AMC rejected the application', remarks, 'amc');
    }
    saveApps(apps);
    closeAppDetail();
    renderDashboard();
  }

  /* ---------- Language ---------- */
  const TRANSLATIONS = {
    en: {
      navHome: 'Home', navSchemes: 'Scheme Guidelines', navApply: 'Apply', navFaqs: 'FAQs', navGrievances: 'Grievances', navGuidelines: 'Operational Guidelines',
      login: 'Login', register: 'Register', logout: 'Logout',
      heroTitle: 'Khelo India Sports Goods Manufacturing Scheme',
      heroBtn: 'View Schemes',
      statOutlay: 'Total Outlay', statSub: 'Sub-components',
      incentivesTitle: 'Incentives', incentivesDesc: 'Support for investment, production and infrastructure',
      interventionsTitle: 'Interventions', interventionsDesc: 'Support for testing, research, start-ups and market development',
      outlayWord: 'Outlay',
      guidelinesTitle: 'Operational Guidelines', guidelinesDesc: 'Download the Operational Guidelines document for each Sub-component.',
      processTitle: 'How to apply',
      process1h: 'Check Eligibility', process1p: 'Read the eligibility conditions for the Sub-component in the Operational Guidelines.',
      process2h: 'Apply Online', process2p: 'While its Call for Proposals is open, apply through this portal with the forms and documents in the Annexures.',
      process3h: 'Scrutiny and recommendation', process3p: 'The application is examined as set out in the Operational Guidelines.',
      process4h: 'Decision', process4p: 'On approval, the Department issues a Sanction Order or Approval Letter; funds are released as it specifies.',
      footerAbout: 'Khelo India Sports Goods Manufacturing Scheme',
      footerAboutDesc: 'Department of Sports, Ministry of Youth Affairs &amp; Sports, Government of India',
      footerLinks: 'Links', footerContact: 'Contact Us',
      footerContactDesc: 'Department of Sports<br>Ministry of Youth Affairs &amp; Sports<br>7th Floor, Zone 2, GPOA 3 Building<br>Netaji Nagar, New Delhi 110023',
      footerCopyright: '© 2026 Department of Sports. All rights reserved.',
      footerTerms: 'Terms of Use', footerPrivacy: 'Privacy Policy', footerAccessibility: 'Accessibility',
      loginTitle: 'Log In', loginDesc: 'Applicants and officials sign in to the Khelo India Sports Goods Manufacturing Scheme Portal.',
      loginEmail: 'Email / Username', loginPassword: 'Password', loginSubmit: 'Log In', loginSwitch: 'New applicant? Register',
      registerTitle: 'Register', registerDesc: 'Create an account to apply for scheme incentives.',
      registerName: 'Full Name', registerEmail: 'Email', registerMobile: 'Mobile Number', registerPassword: 'Password',
      registerSubmit: 'Register', registerSwitch: 'Already have an account? Login',
      modalCancel: 'Cancel',
      faqsTitle: 'Frequently Asked Questions', faqsDesc: 'Answers to common questions about the scheme and this portal.'
    },
    hi: {
      navHome: 'होम', navSchemes: 'स्कीम दिशानिर्देश', navApply: 'आवेदन करें', navFaqs: 'सामान्य प्रश्न', navGrievances: 'शिकायतें', navGuidelines: 'परिचालन दिशानिर्देश',
      login: 'लॉग इन', register: 'पंजीकरण', logout: 'लॉग आउट',
      heroTitle: 'खेलो इंडिया खेल सामग्री विनिर्माण स्कीम',
      heroBtn: 'योजनाएं देखें',
      statOutlay: 'कुल परिव्यय', statSub: 'उप-घटक',
      incentivesTitle: 'प्रोत्साहन (इंसेंटिव्स)', incentivesDesc: 'निवेश, उत्पादन और अवसंरचना के लिए सहायता',
      interventionsTitle: 'हस्तक्षेप (इंटरवेंशन्स)', interventionsDesc: 'परीक्षण, अनुसंधान, स्टार्ट-अप और बाजार विकास के लिए सहायता',
      outlayWord: 'परिव्यय',
      guidelinesTitle: 'परिचालन दिशानिर्देश', guidelinesDesc: 'प्रत्येक उप-घटक के लिए परिचालन दिशानिर्देश दस्तावेज़ डाउनलोड करें।',
      processTitle: 'आवेदन कैसे करें',
      process1h: 'पात्रता जांचें', process1p: 'परिचालन दिशानिर्देशों में उप-घटक की पात्रता शर्तें पढ़ें।',
      process2h: 'ऑनलाइन आवेदन करें', process2p: 'प्रस्ताव आमंत्रण खुला रहने के दौरान, अनुलग्नकों में दिए प्रपत्रों और दस्तावेजों के साथ इस पोर्टल से आवेदन करें।',
      process3h: 'जांच और अनुशंसा', process3p: 'परिचालन दिशानिर्देशों के अनुसार आवेदन की जांच होती है।',
      process4h: 'निर्णय', process4p: 'अनुमोदन होने पर विभाग स्वीकृति आदेश या अनुमोदन पत्र जारी करता है; राशि उसी के अनुसार जारी होती है।',
      footerAbout: 'खेलो इंडिया खेल सामग्री विनिर्माण स्कीम',
      footerAboutDesc: 'खेल विभाग, युवा कार्यक्रम एवं खेल मंत्रालय, भारत सरकार',
      footerLinks: 'लिंक', footerContact: 'संपर्क करें',
      footerContactDesc: 'खेल विभाग<br>युवा कार्यक्रम एवं खेल मंत्रालय<br>सातवां तल, ज़ोन 2, जीपीओए 3 भवन<br>नेताजी नगर, नई दिल्ली 110023',
      footerCopyright: '© 2026 खेल विभाग। सर्वाधिकार सुरक्षित।',
      footerTerms: 'उपयोग की शर्तें', footerPrivacy: 'गोपनीयता नीति', footerAccessibility: 'सुगम्यता',
      loginTitle: 'लॉग इन करें', loginDesc: 'आवेदक और अधिकारी खेलो इंडिया खेल सामग्री विनिर्माण स्कीम पोर्टल में साइन इन करें।',
      loginEmail: 'ईमेल / उपयोगकर्ता नाम', loginPassword: 'पासवर्ड', loginSubmit: 'लॉग इन करें', loginSwitch: 'नए आवेदक हैं? पंजीकरण करें',
      registerTitle: 'पंजीकरण करें', registerDesc: 'योजना के प्रोत्साहनों के लिए आवेदन हेतु खाता बनाएं।',
      registerName: 'पूरा नाम', registerEmail: 'ईमेल', registerMobile: 'मोबाइल नंबर', registerPassword: 'पासवर्ड',
      registerSubmit: 'पंजीकरण करें', registerSwitch: 'पहले से खाता है? लॉग इन करें',
      modalCancel: 'रद्द करें',
      faqsTitle: 'सामान्य प्रश्न', faqsDesc: 'इस योजना और इस पोर्टल के बारे में सामान्य प्रश्नों के उत्तर।'
    }
  };

  function setLang(lang) {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key] != null) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.getAttribute('data-i18n-html');
      if (dict[key] != null) el.innerHTML = dict[key];
    });
    document.getElementById('langSelect').value = lang;
    try { localStorage.setItem('cipsLang', lang); } catch (e) {}
  }

  function initLang() {
    let saved = 'en';
    try { saved = localStorage.getItem('cipsLang') || 'en'; } catch (e) {}
    setLang(saved);
  }

  renderSchemeCards();
  renderComponentLinks('navFlyoutIncentives', 'navFlyoutInterventions', startApplication);
  renderComponentLinks('heroLinksIncentives', 'heroLinksInterventions', scrollToCard);
  renderGuidelinesList();
  setFormComp(currentSelectedComp);
  initLang();
  window.addEventListener('resize', updateClipping);
