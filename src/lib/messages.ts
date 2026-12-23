/* Messages the server gives, in English and Hindi. Those that Version 3 already shows are copied from it word for
   word (v3-signin.js); the few new ones are marked "new". */
export type Msg = readonly [string, string];

export const M = {
  mobile: ['Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.', '6, 7, 8 या 9 से शुरू होने वाला मान्य 10 अंकों का मोबाइल नंबर दर्ज करें।'],
  otpExpired: ['This OTP has expired. Request a new one.', 'यह ओटीपी समाप्त हो गया है। नया अनुरोध करें।'],
  otpTooMany: ['Too many wrong attempts. Request a new OTP.', 'बहुत अधिक गलत प्रयास। नया ओटीपी अनुरोध करें।'],
  otpWrong: ['The OTP is not correct. Check it and try again.', 'ओटीपी सही नहीं है। जांचकर फिर से प्रयास करें।'],
  regTaken: ['This registration cannot sign in: its email address is also used by another account.', 'यह पंजीकरण साइन इन नहीं कर सकता: इसका ईमेल पता किसी अन्य खाते में भी उपयोग हो रहा है।'],
  entity: ['Enter the name of the entity.', 'संस्था का नाम दर्ज करें।'],
  type: ['Select the type of entity.', 'संस्था का प्रकार चुनें।'],
  pan: ['Enter a valid PAN: 5 letters, 4 digits and a letter.', 'मान्य पैन दर्ज करें: 5 अक्षर, 4 अंक और एक अक्षर।'],
  cin: ['Enter a valid 21-character CIN or an LLPIN such as AAB-1234, or leave it blank.', 'मान्य 21 अक्षरों का सीआईएन या AAB-1234 जैसा एलएलपीआईएन दर्ज करें, या खाली छोड़ें।'],
  state: ['Select the State or Union Territory.', 'राज्य या केंद्र शासित प्रदेश चुनें।'],
  nodal: ['Enter the name of the Authorised Signatory.', 'अधिकृत हस्ताक्षरकर्ता का नाम दर्ज करें।'],
  desig: ['Enter the designation of the Authorised Signatory.', 'अधिकृत हस्ताक्षरकर्ता का पदनाम दर्ज करें।'],
  email: ['Enter a valid email address.', 'मान्य ईमेल पता दर्ज करें।'],
  emailTaken: ['This email address is already used on the portal. Enter another email address.', 'यह ईमेल पता पोर्टल पर पहले से उपयोग में है। दूसरा ईमेल पता दर्ज करें।'],
  regMobile: ['Enter a valid 10-digit mobile number.', 'मान्य 10 अंकों का मोबाइल नंबर दर्ज करें।'],
  regReturned: ['This number has a registration returned for correction. Sign in with it to correct and resubmit the registration.', 'इस नंबर का पंजीकरण सुधार के लिए लौटाया गया है। पंजीकरण सुधारकर दोबारा जमा करने के लिए इससे साइन इन करें।'],
  regExists: ['This mobile number is already registered. Sign in with it instead.', 'यह मोबाइल नंबर पहले से पंजीकृत है। इसके बजाय इससे साइन इन करें।'],
  decl: ['Accept the declaration to submit.', 'जमा करने के लिए घोषणा स्वीकार करें।'],
  /* new */
  otpWait: ['Wait {0} seconds before requesting a new OTP.', 'नया ओटीपी मांगने से पहले {0} सेकंड प्रतीक्षा करें।'],
  otpHour: ['Too many OTP requests for this number. Try again after an hour.', 'इस नंबर के लिए बहुत अधिक ओटीपी अनुरोध। एक घंटे बाद फिर से प्रयास करें।'],
  otpNotSet: ['OTP sending is not set up on this server yet. Contact the Department.', 'इस सर्वर पर ओटीपी भेजना अभी स्थापित नहीं है। विभाग से संपर्क करें।'],
  otpNotSent: ['The OTP could not be sent just now. Please try again in a few minutes.', 'ओटीपी अभी नहीं भेजा जा सका। कृपया कुछ मिनट बाद फिर से प्रयास करें।'],
  otpNoEmail: ['No registration with an email address was found for this mobile number, so the OTP cannot be sent. Contact the Department.', 'इस मोबाइल नंबर के लिए ईमेल पते वाला कोई पंजीकरण नहीं मिला, इसलिए ओटीपी नहीं भेजा जा सकता। विभाग से संपर्क करें।'],
  signInFirst: ['Sign in on the Sign In page first.', 'पहले साइन इन पृष्ठ पर साइन इन करें।'],
  officialFirst: ['Sign in with your official account first.', 'पहले अपने आधिकारिक खाते से साइन इन करें।'],
  noDesk: ['Your account cannot use this desk.', 'आपका खाता इस डेस्क का उपयोग नहीं कर सकता।'],
  badLogin: ['The email address or password is not correct.', 'ईमेल पता या पासवर्ड सही नहीं है।'],
  regNotYours: ['Sign in with the OTP of this registration\'s mobile number to correct it.', 'इस पंजीकरण को सुधारने के लिए इसके मोबाइल नंबर के ओटीपी से साइन इन करें।'],
  regNotReturned: ['This registration is not open for correction.', 'यह पंजीकरण सुधार के लिए खुला नहीं है।'],
  fileMissing: ['Upload the {0} again: the file did not reach the portal.', '{1} दोबारा अपलोड करें: फ़ाइल पोर्टल तक नहीं पहुंची।'],
  conflict: ['This record was changed at another desk or in another window. The page will now load the latest version.', 'यह रिकॉर्ड किसी अन्य डेस्क या विंडो में बदला गया है। पृष्ठ अब नवीनतम संस्करण लोड करेगा।'],
  notAllowed: ['You cannot make this change.', 'आप यह परिवर्तन नहीं कर सकते।'],
  noSamples: ['Sample records are not kept on the portal.', 'नमूना रिकॉर्ड पोर्टल पर नहीं रखे जाते।'],
  noDelete: ['Applications cannot be deleted on this portal.', 'इस पोर्टल पर आवेदन हटाए नहीं जा सकते।'],
  history: ['The history of an application cannot be changed or removed.', 'आवेदन का इतिहास बदला या हटाया नहीं जा सकता।'],
  stage: ['This desk cannot move the application to that step.', 'यह डेस्क आवेदन को उस चरण पर नहीं भेज सकता।'],
  fileType: ['Upload a PDF, PNG or JPEG file.', 'पीडीएफ, पीएनजी या जेपीईजी फ़ाइल अपलोड करें।'],
  fileBig: ['The file is larger than {0} MB.', 'फ़ाइल {0} एमबी से बड़ी है।'],
  fileNone: ['The file could not be found, or you cannot open it.', 'फ़ाइल नहीं मिली, या आप इसे नहीं खोल सकते।']
} satisfies Record<string, Msg>;

export const fill = (m: Msg, ...a: (string | number)[]): Msg =>
  [m[0].replace(/\{(\d)\}/g, (_, i) => String(a[+i] ?? '')), m[1].replace(/\{(\d)\}/g, (_, i) => String(a[+i] ?? ''))];
