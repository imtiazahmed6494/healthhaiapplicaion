import { getLanguage, localDigits } from './index.js'

/** Bangla for the standard entries of the doctor directory. Their stored names are in English. */
const NAMES = {
  'General Medicine': 'সাধারণ চিকিৎসা (মেডিসিন)',
  Cardiology: 'হৃদরোগ',
  Dermatology: 'চর্মরোগ',
  Neurology: 'স্নায়ুরোগ',
  Paediatrics: 'শিশুরোগ',
  Gynaecology: 'স্ত্রীরোগ',
  Orthopaedics: 'হাড় ও জোড়ার রোগ (অর্থোপেডিকস)',
  Psychiatry: 'মানসিক রোগ',
  'General health concerns and first consultations.': 'সাধারণ স্বাস্থ্য সমস্যা ও প্রথম পরামর্শ।',
  'Heart and blood vessels.': 'হৃদযন্ত্র ও রক্তনালি।',
  'Skin, hair and nails.': 'ত্বক, চুল ও নখ।',
  'Brain, spine and nerves.': 'মস্তিষ্ক, মেরুদণ্ড ও স্নায়ু।',
  'Health of infants, children and teenagers.': 'নবজাতক, শিশু ও কিশোর-কিশোরীদের স্বাস্থ্য।',
  'Female reproductive health and pregnancy.': 'নারীর প্রজনন স্বাস্থ্য ও গর্ভাবস্থা।',
  'Bones, joints and muscles.': 'হাড়, জোড়া ও পেশি।',
  'Mental health.': 'মানসিক স্বাস্থ্য।',
  Dhaka: 'ঢাকা',
  Chattogram: 'চট্টগ্রাম',
  Sylhet: 'সিলেট',
  Rajshahi: 'রাজশাহী',
  Khulna: 'খুলনা',
  Barishal: 'বরিশাল',
  Rangpur: 'রংপুর',
  Mymensingh: 'ময়মনসিংহ',
  Physician: 'মেডিসিন ডাক্তার',
  Cardiologist: 'হৃদরোগ বিশেষজ্ঞ',
  Dermatologist: 'চর্মরোগ বিশেষজ্ঞ',
  Neurologist: 'স্নায়ুরোগ বিশেষজ্ঞ',
  Paediatrician: 'শিশুরোগ বিশেষজ্ঞ',
  Gynaecologist: 'স্ত্রীরোগ বিশেষজ্ঞ',
  Orthopaedist: 'হাড় ও জোড়া বিশেষজ্ঞ',
  Psychiatrist: 'মানসিক রোগ বিশেষজ্ঞ',
}

/**
 * A directory text in the current language. Names that an administrator typed are not in the list
 * and stay as they are.
 */
export function directoryText(text) {
  if (getLanguage() !== 'bn') return text
  // The invented entries from the load_sample_doctors command.
  const hospital = text.match(/^Sample Hospital (\w+)$/)
  if (hospital) return `${NAMES[hospital[1]] ?? hospital[1]} নমুনা হাসপাতাল`
  const doctor = text.match(/^Sample (\w+) (\d+)$/)
  if (doctor) return `নমুনা ${NAMES[doctor[1]] ?? doctor[1]} ${localDigits(doctor[2])}`
  return NAMES[text] ?? text
}

const SEARCH_WORDS = Object.entries({ ...NAMES, Sample: 'নমুনা', Hospital: 'হাসপাতাল' })
  .map(([english, bangla]) => [bangla.replace(/ \(.*\)$/, ''), english])
  .sort(([first], [second]) => second.length - first.length) // the longest match wins

/**
 * Adds an English version to a search typed in Bangla, because the standard entries are stored
 * in English. A search with other Bangla words, such as a typed name, gets none.
 */
export function withEnglishSearch(search) {
  if (!/[\u0980-\u09ff]/.test(search)) return { search }
  let english = search.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6))
  for (const [bangla, name] of SEARCH_WORDS) english = english.replaceAll(bangla, ` ${name} `)
  english = english.replace(/[\s,]+/g, ' ').trim()
  return /[\u0980-\u09ff]/.test(english) ? { search } : { search, search_en: english }
}
