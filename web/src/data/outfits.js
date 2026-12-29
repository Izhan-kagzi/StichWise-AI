// Outfits shown on the Home and Outfit Guide pages. Every outfit maps to garments
// the calculation engine really supports (upper and/or lower); nothing else is offered.
export const CATEGORIES = ["Traditional Indian wear", "Formal wear", "Wedding wear", "Indo-Western wear"];

export const OUTFITS = [
  { slug: "kurta-pajama", name: "Kurta Pajama", category: "Traditional Indian wear", upper: "kurta", lower: "pajama", tone: 0, pattern: 0,
    blurb: "A knee-length kurta with pajama. Choose a short or normal kurta, a proper or Chinese (stand patti) collar, and a normal or round daman.",
    story: "The everyday and festive classic. The kurta and the pajama are cut from separate cloths, so the app estimates them separately and adds them up on the shopping list." },
  { slug: "aligarh", name: "Aligarh Pajama", category: "Traditional Indian wear", upper: null, lower: "aligarh", tone: 1, pattern: 3,
    blurb: "A fitted, ruched trouser for kurtas and sherwanis, estimated from waist, hips, thigh, knee, hem and jhola.",
    story: "A bottom wear only estimate. Add a kurta or sherwani in the calculator if you are also stitching the top." },
  { slug: "salwaar", name: "Salwaar", category: "Traditional Indian wear", upper: null, lower: "salwaar", tone: 2, pattern: 2,
    blurb: "A wide, pleated trouser. The estimate uses the same lower body measurements plus the crotch depth (jhola).",
    story: "No tailor baseline was supplied for salwaar, so the estimate comes from the model and the provisional charts only." },
  { slug: "shirt-trouser", name: "Shirt and Trouser", category: "Formal wear", upper: "shirt", lower: "pant", tone: 3, pattern: 0,
    blurb: "A shirt (half or full sleeve, proper or Chinese collar) with a pant in a straight, bell-bottom or narrow cut.",
    story: "The shirt is usually bought as shirting and the pant as suiting. The app suggests each, and you can change both." },
  { slug: "blazer", name: "Blazer", category: "Formal wear", upper: "blazer", lower: "pant", tone: 0, pattern: 1,
    blurb: "A tailored jacket, with optional lining and pattern-matching allowances, paired with a pant.",
    story: "Lining and matched patterns are the two things that most often add cloth to a blazer, and both are offered as optional extras." },
  { slug: "sherwani", name: "Sherwani", category: "Wedding wear", upper: "sherwani", lower: "pajama", tone: 1, pattern: 3,
    blurb: "A long, closed-collar coat for weddings and ceremonies, shown here with a pajama (change the bottom in the calculator).",
    story: "No extra design allowances were supplied for sherwani, so heavy embroidery, panels or a layered design need a word with your tailor." },
  { slug: "jodhpuri-suit", name: "Jodhpuri Suit", category: "Wedding wear", upper: "jodhpuri", lower: "pant", tone: 2, pattern: 1,
    blurb: "A mandarin-collar jacket with a matching pant. The jacket estimate can add optional lining and pattern matching.",
    story: "The chart value for the Jodhpuri jacket is treated as the jacket only. The trousers come from the pant estimate." },
  { slug: "indo-western", name: "Indo-Western", category: "Indo-Western wear", upper: "indowestern", lower: "pant", tone: 3, pattern: 2,
    blurb: "A jacket with a kurta-style cut, paired with a pant. The jacket estimate is for the jacket only.",
    story: "The scope of the supplied chart (jacket only, or jacket with trousers) is unconfirmed, so it is treated as the jacket only." },
];

export const bySlug = (slug) => OUTFITS.find((o) => o.slug === slug);
export const calcLink = (o) => "/calculator?" + [o.upper ? "upper=" + o.upper : "", o.lower ? "lower=" + o.lower : ""].filter(Boolean).join("&");
export const NAV_OUTFITS = ["kurta-pajama", "jodhpuri-suit", "indo-western", "shirt-trouser", "sherwani", "blazer"].map(bySlug);
