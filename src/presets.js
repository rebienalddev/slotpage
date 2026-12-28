import { normalizeConfig } from "./booking.js";

const weekdaySlots = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
const studioSlots = ["06:30", "07:30", "08:30", "10:00", "12:00", "17:00", "18:00", "19:00"];
const resortSlots = ["14:00"];

export const PRESETS = [
  {
    id: "dental",
    label: "Dental / Aesthetic Clinic",
    hint: "Consults, whitening, and skin treatments",
    config: normalizeConfig({
      name: "Lumina Aesthetic & Dental",
      tagline: "Gentle dentistry and skin care in a calm clinic.",
      location: "2F High Street, BGC, Taguig",
      mapsUrl: "https://maps.google.com/?q=Bonifacio+High+Street+Taguig",
      currency: "PHP",
      hours: "Mon–Sat, 9:00 AM – 6:00 PM",
      days: [1, 2, 3, 4, 5, 6],
      slots: weekdaySlots,
      services: [
        {
          name: "New Patient Consultation",
          price: 800,
          duration: 30,
          note: "Exam, photos, and a clear treatment plan.",
        },
        {
          name: "In-Clinic Teeth Whitening",
          price: 8500,
          duration: 75,
          note: "Single session with shade check.",
        },
        {
          name: "Hydrafacial Glow",
          price: 3500,
          duration: 60,
          note: "Deep cleanse, extract, and hydrate.",
        },
        {
          name: "Clear Aligners Assessment",
          price: 1500,
          duration: 45,
          note: "Scan, bite review, and timeline.",
        },
      ],
      destination: "whatsapp",
      destinationValue: "639171234567",
      depositNote: "₱500 GCash reservation fee to lock your slot.",
      theme: "clinical",
      accent: "#1d4e89",
    }),
  },
  {
    id: "resort",
    label: "Private Resort / Staycation",
    hint: "Villa stays, day tours, and overnight packages",
    config: normalizeConfig({
      name: "Cove & Palm Private Villa",
      tagline: "A quiet cove stay with breakfast and a private pool.",
      location: "Laiya, San Juan, Batangas",
      mapsUrl: "https://maps.google.com/?q=Laiya+San+Juan+Batangas",
      currency: "PHP",
      hours: "Check-in 2:00 PM · Check-out 12:00 NN",
      days: [0, 1, 2, 3, 4, 5, 6],
      slots: resortSlots,
      services: [
        {
          name: "Overnight Villa Stay",
          price: 12500,
          duration: 1320,
          note: "Up to 6 guests. Breakfast included.",
        },
        {
          name: "Day Tour Package",
          price: 4500,
          duration: 480,
          note: "8:00 AM – 4:00 PM pool and cottage access.",
        },
        {
          name: "Barkada Overnight",
          price: 16800,
          duration: 1320,
          note: "Up to 10 guests with extra bedding.",
        },
        {
          name: "Sunset Dinner Add-on",
          price: 2800,
          duration: 120,
          note: "Private table for two by the cove.",
        },
      ],
      destination: "whatsapp",
      destinationValue: "639189876543",
      depositNote: "₱2,000 GCash deposit to reserve your dates.",
      theme: "resort",
      accent: "#c45c26",
    }),
  },
  {
    id: "salon",
    label: "Salon / Spa",
    hint: "Cuts, color, and restorative spa rituals",
    config: normalizeConfig({
      name: "Atelier Hair & Wellness",
      tagline: "Precision cuts, lived-in color, and quiet spa hours.",
      location: "Legazpi Village, Makati",
      mapsUrl: "https://maps.google.com/?q=Legazpi+Village+Makati",
      currency: "PHP",
      hours: "Tue–Sun, 10:00 AM – 7:00 PM",
      days: [0, 2, 3, 4, 5, 6],
      slots: ["10:00", "11:30", "13:00", "14:30", "16:00", "17:30"],
      services: [
        {
          name: "Signature Cut & Blowdry",
          price: 1200,
          duration: 60,
          note: "Consultation, cut, and finish.",
        },
        {
          name: "Lived-in Color",
          price: 4500,
          duration: 150,
          note: "Toner included. Patch test advised.",
        },
        {
          name: "Scalp Ritual",
          price: 1800,
          duration: 50,
          note: "Massage, mask, and steam.",
        },
        {
          name: "Gel Manicure",
          price: 900,
          duration: 70,
          note: "Shape, cuticle care, and gel color.",
        },
      ],
      destination: "messenger",
      destinationValue: "atelierhairwellness",
      depositNote: "₱300 Maya deposit required for color services.",
      theme: "clean",
      accent: "#7c4a3a",
    }),
  },
  {
    id: "fitness",
    label: "Pilates / Fitness Studio",
    hint: "Reformer classes, privates, and intro packs",
    config: normalizeConfig({
      name: "Forme Reformer Studio",
      tagline: "Small-group reformer sessions with coaches who watch form.",
      location: "Kapitolyo, Pasig",
      mapsUrl: "https://maps.google.com/?q=Kapitolyo+Pasig",
      currency: "PHP",
      hours: "Daily, 6:30 AM – 8:00 PM",
      days: [0, 1, 2, 3, 4, 5, 6],
      slots: studioSlots,
      services: [
        {
          name: "Intro Reformer Class",
          price: 650,
          duration: 50,
          note: "First visit. Grip socks available.",
        },
        {
          name: "Group Reformer",
          price: 850,
          duration: 50,
          note: "Max 6 reformers per session.",
        },
        {
          name: "Private Coaching",
          price: 2200,
          duration: 55,
          note: "One-on-one programming.",
        },
        {
          name: "Duet Session",
          price: 2800,
          duration: 55,
          note: "Train with a partner.",
        },
      ],
      destination: "email",
      destinationValue: "hello@formestudio.ph",
      depositNote: "₱200 reservation fee, deducted from your class pack.",
      theme: "studio",
      accent: "#d6ff4b",
    }),
  },
];

export function getPreset(id) {
  return PRESETS.find((preset) => preset.id === id) || PRESETS[0];
}
