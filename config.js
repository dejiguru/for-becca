/**
 * ============================================================
 *  BECCA'S CHRISTMAS GIFT — EASY CONFIGURATION
 * ============================================================
 *  Edit anything below to personalize the website.
 */

window.GIFT_CONFIG = {
  recipientFullName: "Rebecca",
  recipientNickname: "Becca",
  senderName: "Yours Always",
  senderWhatsApp: "2348135960962",
  senderEmail: "dejiguru@gmail.com",
  year: 2026,
  pageTitle: "For Becca — Merry Christmas",

  // Whole-Website Favorite Food Lock Screen
  siteLock: {
    enabled: true,
    kicker: "Merry Christmas, Beautiful",
    title: "Before You Open This...",
    question: "What is your favorite food?",
    hint: "Only the real Becca knows this one",
    acceptedAnswers: ["rice"],
    isPlaceholder: false
  },

  // Opening Snow Globe Card
  introKicker: "December 25 · Made Just For You",
  introSubtitle:
    "Shake the snow globe, flip through our moments, spin the 3D tree, and save the golden card at the bottom.",

  // Hero Snow Globe Photo (Becca's joyful solo portrait — no couple photo on Slide 1!)
  heroPhotoSrc: "./assets/originals/IMG-20261225-WA0040.jpg",
  heroPhotoFallback: "./assets/originals/IMG-20261219-WA0135.jpg",

  // Photo & Video Gallery (ALL of Becca's photos + couple photo + Christmas Day video!)
  memories: [
    {
      id: "becca-bw-smile",
      type: "image",
      src: "./assets/originals/IMG-20261225-WA0040.jpg",
      dateLabel: "BECCA",
      frontTitle: "That Million-Dollar Smile",
      backNote:
        "Black and white, full color, any day of the year — that smile still steals the whole show.",
      tilt: -1.8
    },
    {
      id: "becca-red-white",
      type: "image",
      src: "./assets/originals/IMG-20261221-WA0031.jpg",
      dateLabel: "GRACE",
      frontTitle: "Classy in Red & White",
      backNote:
        "Even your outfit got the Christmas memo — effortlessly elegant from head to toe.",
      tilt: 1.9
    },
    {
      id: "becca-green-dress",
      type: "image",
      src: "./assets/originals/IMG-20261219-WA0135.jpg",
      dateLabel: "PLAYFUL",
      frontTitle: "Pretty in Green",
      backNote:
        "Peace signs, that playful look, and glowing in green — seriously unfair how good you look.",
      tilt: -1.6
    },
    {
      id: "us-favorite",
      type: "image",
      src: "./assets/images/couple-upscaled.jpg",
      fallbackSrc: "./assets/originals/IMG-20261219-WA0138.jpg",
      dateLabel: "US",
      frontTitle: "My Favorite Duo",
      backNote:
        "Even a quick random selfie becomes my favorite photo the second you peek into the frame.",
      tilt: 2.0
    },
    {
      id: "becca-soft-smile",
      type: "image",
      src: "./assets/originals/IMG-20261221-WA0029.jpg",
      dateLabel: "SWEET",
      frontTitle: "Soft & Stunning",
      backNote:
        "One calm little smile from you is all it takes to make a hectic day feel light again.",
      tilt: -2.0
    },
    {
      id: "becca-queen",
      type: "image",
      src: "./assets/originals/IMG-20261221-WA0026.jpg",
      dateLabel: "QUEEN",
      frontTitle: "Main Character Energy",
      backNote:
        "Walk into every room like this — poised, confident, and unforgettable. Proud of you always.",
      tilt: 1.5
    }
  ],

  // Special Dedicated Video Slide (the only video of you two together!)
  specialVideo: {
    tag: "Screen 3 · Special Memory",
    title: "Our Only Video Together",
    subtitle: "I wanted this one to have its own special spot.",
    src: "./assets/originals/VID-20261225-WA0039.mp4",
    poster: "./assets/images/couple-upscaled.jpg",
    caption: "Every time I replay this, I smile. Here's to making a hundred more together."
  },

  // 3D Christmas Tree Clickable Ornaments ("Reasons I'm Thankful For You")
  ornaments: [
    {
      id: 1,
      title: "Your Playful Energy",
      note: "The way you turn a completely ordinary moment into something funny without even trying.",
      color: "red"
    },
    {
      id: 2,
      title: "Your Warmth",
      note: "Talking to you feels calm, easy, and always worth staying for — like coming home for Christmas.",
      color: "white"
    },
    {
      id: 3,
      title: "That Pretty Smile",
      note: "Even in quick candid pictures, you light up the whole frame every single time.",
      color: "gold"
    },
    {
      id: 4,
      title: "How Real You Are",
      note: "No pretending, no extra noise — just you being effortlessly yourself. That's rare.",
      color: "red"
    },
    {
      id: 5,
      title: "Our Little Moments",
      note: "Inside jokes, random selfies, late chats, and small check-ins mean way more than big loud gestures.",
      color: "white"
    },
    {
      id: 6,
      title: "Your Grace",
      note: "You carry yourself with a quiet, pretty confidence that makes me proud every time I look at you.",
      color: "green"
    },
    {
      id: 7,
      title: "Being My Peace",
      note: "Even when a day gets hectic, knowing I can hear from you or see your face resets everything.",
      color: "red"
    },
    {
      id: 8,
      title: "Next Year With You",
      note: "I'm genuinely excited for all the dates, photos, laughs, and memories waiting for us ahead.",
      color: "gold"
    }
  ],

  // Redeemable Holiday Love Coupons
  coupons: [
    {
      id: "movie-night",
      badge: "NO. 01",
      title: "Movie Night — Your Pick",
      description: "Whatever we watch, zero complaining, snacks fully covered by me.",
      meta: "Redeemable Anytime"
    },
    {
      id: "treat-date",
      badge: "NO. 02",
      title: "A Treat Date on Me",
      description: "Food, drinks, ice cream, or that spot you've been wanting to try.",
      meta: "Zero Excuses"
    },
    {
      id: "late-gist",
      badge: "NO. 03",
      title: "Uninterrupted Call & Gist",
      description: "Phone face-down on everything else. Just you, me, and all the stories.",
      meta: "Priority Access"
    },
    {
      id: "christmas-hug",
      badge: "NO. 04",
      title: "One Big Warm Hug",
      description: "Good for an extra-long hug the very next time I get you in my arms.",
      meta: "Unlimited Uses"
    }
  ],

  // Wax-Sealed Christmas Love Letter
  letter: {
    salutation: "Dearest Becca,",
    paragraphs: [
      "Merry Christmas, beautiful. I wanted to give you something that wasn't just a quick message that disappears in a busy chat — something you can open whenever you want a reminder of how much you mean to me.",
      "Looking back at our moments together, it really is the simple things that stay with me: your playful expressions when I try to take a selfie, the warmth you carry so effortlessly, and how genuinely happy I feel whenever you're around.",
      "Thank you for being yourself, for the laughs, and for making this year brighter just by being in it. I pray this new season brings you peace, joy, soft days, and every good thing your heart has been quietly wishing for.",
      "Here's to more pictures together, more adventures, and way more memories worth keeping. Scroll just below when you're done — I left a little Christmas airtime surprise for you."
    ],
    closing: "With all my warmth,",
    signature: "Yours Always"
  },

  // Festive ₦1,000 Airtime Scratch-Off Card
  airtime: {
    enabled: true,
    amount: "₦1,000",
    subtitle: "Christmas Airtime Gift",
    pin: "2057-2585-1903-5936",
    isPlaceholder: false,
    networkLabel: "MTN • Airtel • Glo • 9mobile",
    requireSecret: false
  }
};
