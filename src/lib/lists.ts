/* Lists copied word for word from Version 3 (v3-signin.js and v3-forms.js), so the server checks the same values
   the screens offer. */

export const STATES: string[] = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal"
];

/* kinds of applicant chosen at registration: [id, English, Hindi] */
export const REG_TYPES: [string, string, string][] = [
  [
    "state",
    "State Government corporation, agency, authority or SPV",
    "राज्य सरकार का निगम, एजेंसी, प्राधिकरण या एसपीवी"
  ],
  [
    "park",
    "Industrial park or estate developer",
    "औद्योगिक पार्क या एस्टेट डेवलपर"
  ],
  [
    "company",
    "Company incorporated under the Companies Act, 2013",
    "कंपनी अधिनियम, 2013 के अंतर्गत निगमित कंपनी"
  ],
  [
    "llp",
    "Limited liability partnership (LLP)",
    "सीमित देयता भागीदारी (एलएलपी)"
  ],
  [
    "firm",
    "Registered partnership firm",
    "पंजीकृत भागीदारी फर्म"
  ],
  [
    "msme",
    "MSME with Udyam Registration",
    "उद्यम पंजीकरण वाला एमएसएमई"
  ],
  [
    "startup",
    "Start-up recognised by DPIIT",
    "डीपीआईआईटी से मान्यता प्राप्त स्टार्ट-अप"
  ],
  [
    "incubator",
    "Incubator",
    "इनक्यूबेटर"
  ],
  [
    "edu",
    "Educational or research institution",
    "शैक्षणिक या अनुसंधान संस्थान"
  ],
  [
    "training",
    "Training provider",
    "प्रशिक्षण प्रदाता"
  ],
  [
    "assoc",
    "Industry association",
    "उद्योग संघ"
  ],
  [
    "sec8",
    "Section 8 company",
    "धारा 8 कंपनी"
  ],
  [
    "coop",
    "Cooperative",
    "सहकारी संस्था"
  ],
  [
    "brand",
    "National or global brand, or retail chain",
    "राष्ट्रीय या वैश्विक ब्रांड, या खुदरा श्रृंखला"
  ],
  [
    "foreign",
    "Foreign company manufacturing in India",
    "भारत में विनिर्माण करने वाली विदेशी कंपनी"
  ],
  [
    "other",
    "Other",
    "अन्य"
  ]
];

/* who may apply under each Sub-component (registration kinds), as v3-forms.js has it */
export const WHO: Record<string, string[]> = {
  "1.1": [
    "state",
    "park"
  ],
  "1.2": [
    "company",
    "llp",
    "firm",
    "foreign",
    "brand"
  ],
  "1.3": [
    "company",
    "llp",
    "msme",
    "startup",
    "brand"
  ],
  "1.4": [
    "state"
  ],
  "2.1": [
    "company",
    "llp",
    "msme",
    "startup"
  ],
  "2.2": [
    "edu",
    "training",
    "assoc",
    "sec8",
    "company",
    "llp",
    "msme",
    "startup",
    "coop"
  ],
  "2.3": [
    "incubator"
  ]
};
