// Plain-language measuring instructions, one entry per measurement the calculator asks for.
export const M = {
  neck: { label: "Neck", group: "upper", where: "Around the base of the neck, where a collar would sit, just above the collarbones.",
    how: "Keep the tape level, with room for one finger between the tape and your neck. Stand relaxed, chin level.", unit: "Inches or cm. Typical adult range is about 13 to 19 in.",
    mistake: "Pulling the tape tight, or measuring high up at the throat." },
  collar: { label: "Collar", group: "upper", where: "The finished collar size of a shirt. It is usually the neck measurement plus about 0.5 to 1 in.",
    how: "Take your neck measurement and add the allowance your tailor uses, or measure the collar of a shirt that fits well, from the centre of the button to the far end of the buttonhole.",
    unit: "Inches or cm.", mistake: "Entering the plain neck number, or measuring a collar that is folded." },
  shoulder: { label: "Shoulder", group: "upper", where: "Straight across the back, from the outer edge of one shoulder to the outer edge of the other.",
    how: "Let your arms hang naturally. Find the bony point at the end of each shoulder and measure between them in a straight line across the upper back.",
    unit: "Inches or cm. Typical range is about 15 to 21 in.", mistake: "Following the curve of the neck or letting the tape sag." },
  bicep: { label: "Bicep", group: "upper", where: "Around the fullest part of the upper arm.",
    how: "Keep the arm relaxed and hanging down. Wrap the tape level around the thickest part, snug but not pressing.",
    unit: "Inches or cm.", mistake: "Flexing the muscle, or measuring at an angle." },
  arm: { label: "Arm length", group: "upper", where: "From the tip of the shoulder, down the outside of the arm, to the wrist bone.",
    how: "Keep the arm slightly bent, as you would hold it naturally. Start at the shoulder point and follow the arm to the wrist.",
    unit: "Inches or cm. Typical range is about 21 to 28 in.", mistake: "Starting at the neck, or measuring with a stiff, straight arm." },
  chest: { label: "Chest", group: "upper", where: "Around the fullest part of the chest, under the arms and across the shoulder blades.",
    how: "Stand relaxed and breathe normally. Keep the tape level all the way round, snug but not tight.",
    unit: "Inches or cm. Typical range is about 32 to 52 in.", mistake: "Letting the tape slip lower at the back, raising the arms, or holding your breath." },
  stomach: { label: "Stomach", group: "upper", where: "Around the belly at its fullest point, usually near or just below the navel.",
    how: "Stand relaxed, without pulling the stomach in. Keep the tape level and snug.",
    unit: "Inches or cm.", mistake: "Sucking in, which makes the garment too tight when you relax." },
  waist: { label: "Waist", group: "both", where: "Around the natural waist, the narrowest part of your torso, above the navel.",
    how: "Bend sideways to find the crease if you are unsure. Keep the tape level and snug. The same waist is used for upper and bottom wear in this calculator.",
    unit: "Inches or cm. Typical range is about 26 to 48 in.", mistake: "Measuring where the trousers sit (lower than the natural waist), or with the tape tilted." },
  hips: { label: "Hips", group: "lower", where: "Around the fullest part of the seat.",
    how: "Stand with your feet together. Wrap the tape level around the fullest part of the hips and seat.",
    unit: "Inches or cm.", mistake: "Letting the tape tilt, or measuring above the fullest point." },
  thigh: { label: "Thigh", group: "lower", where: "Around the top of the thigh, near the crotch, where it is fullest.",
    how: "Stand with your weight on both feet. Wrap the tape around the fullest part of one thigh, snug but not tight.",
    unit: "Inches or cm.", mistake: "Measuring too low on the leg." },
  knee: { label: "Knee", group: "lower", where: "Around the knee, over the kneecap.",
    how: "Stand with the leg straight and relaxed. Wrap the tape level around the knee.",
    unit: "Inches or cm.", mistake: "Bending the knee while measuring." },
  hem: { label: "Pant hem opening", group: "lower", where: "The full circumference of the bottom opening of the leg.",
    how: "Decide the width you want at the bottom of the leg, or measure the opening of a pant you like. Lay it flat, measure across, and double the number to get the circumference.",
    unit: "Inches or cm. Typical range is about 9 to 24 in.", mistake: "Giving the flat half-width without doubling it." },
  jhola: { label: "Jhola (crotch depth)", group: "lower", where: "From the waist down to the crotch.",
    how: "Measure from the natural waist to the crotch point, as your tailor defines it. Some tailors take it while you sit on a firm chair; ask yours which they prefer and use that way each time.",
    unit: "Inches or cm. Typical range is about 9 to 14 in.", mistake: "Guessing it from the inseam, or measuring from the hip instead of the waist." },
  lengthUpper: { label: "Garment length (upper wear)", group: "upper", where: "From the top of the shoulder, beside the neck, straight down the front or back to where you want the hem.",
    how: "Stand straight. Hold the tape at the high point of the shoulder and drop it down to the chosen hem. If unsure, the calculator can estimate a length from your height.",
    unit: "Inches or cm.", mistake: "Measuring from the collar bone or the neck back instead of the shoulder point." },
  lengthLower: { label: "Garment length (bottom wear)", group: "lower", where: "From the waist to the hem.",
    how: "Measure down the outside of the leg from the natural waist to where the hem should land: at the ankle for most trousers, and a little longer if you wear shoes with a heel.",
    unit: "Inches or cm.", mistake: "Forgetting the shoes you will wear, or measuring the inside leg instead." },
  halfSleeve: { label: "Half-sleeve length", group: "upper", where: "From the shoulder seam down the sleeve to where the half sleeve should end, usually above the elbow.",
    how: "Hold the arm relaxed and mark the end point on the upper arm. A standard half sleeve is about 10 in.",
    unit: "Inches or cm.", mistake: "Measuring with the arm bent." },
};

export const UPPER_ORDER = ["neck", "collar", "shoulder", "bicep", "arm", "chest", "stomach", "waist", "lengthUpper", "halfSleeve"];
export const LOWER_ORDER = ["waist", "hips", "thigh", "knee", "hem", "jhola", "lengthLower"];
// which marker on the body diagram belongs to each measurement
export const DIAGRAM_KEY = { neck: "neck", collar: "collar", shoulder: "shoulder", bicep: "bicep", arm: "arm", chest: "chest", stomach: "stomach", waist: "waist", lengthUpper: "length", halfSleeve: "arm", hips: "hips", thigh: "thigh", knee: "knee", hem: "hem", jhola: "jhola", lengthLower: "length" };

export const GENERAL_TIPS = [
  "Measure over thin clothing, or none, and stand relaxed.",
  "Use a soft tailor's tape, not a metal one. Keep it level and snug, not tight.",
  "Ask someone to help for the back and shoulder measurements.",
  "Write each number down straight away, and measure twice.",
  "Use one unit throughout. You can switch between inches and centimetres in the calculator.",
];

// Notes that are specific to a garment. Lengths come from the app's accepted ranges.
export const GARMENT_NOTES = {
  kurta: ["Kurta length is measured from the top of the shoulder to the hem. A normal kurta usually ends around the knee and a short kurta above it.",
    "Pick the collar (proper or Chinese stand patti) and the daman (normal or round) in the calculator. They are part of the estimate, so they are not extra items."],
  jodhpuri: ["Jacket length is measured from the top of the shoulder to the hem, so it covers the hips.",
    "Chest, stomach and shoulder matter most for a close-fitting jacket. Mention any lining or matched pattern as an optional extra in the calculator."],
  shacket: ["Measure shacket length from the shoulder to the hem. Its estimate follows the trained jacket fit profile.",
    "Add a separate lower garment if you also need trousers or pajama fabric."],
  indowestern: ["Jacket length is measured from the shoulder to the hem. Indo-Western jackets are often cut longer than a blazer, so use the length your tailor has planned.",
    "The estimate is for the jacket only. Add a pant in the calculator for the trousers."],
};
