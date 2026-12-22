/* ===================================================================
   YOUR SETTINGS  (open this file in Notepad / any text editor)
   Change only the text between the "quote marks". Keep the commas.
   =================================================================== */
window.HOTEL = {

  /* 1. YOUR HOTEL */
  name:     "La Sky Stay",                 // shown if you have no logo, and in the browser tab
  title:    "Breakfast Order",                // big heading on the page
  subtitle: "Choose your breakfast, set the quantity and your drinks, then send your order.",
  logo:     "logo.png",                       // your logo file (replace logo.png with yours, same name)

  /* 2. COLOURS
     autoColors: true  = the page picks its colours from your logo automatically (easiest).
     autoColors: false = it uses the four colours below (any web colour code). */
  autoColors: false,
  colors: {
    heading:    "#8a5a1c",   // big headings
    accent:     "#c4913f",   // buttons and highlights
    background: "#f8efe1",   // page background
    text:       "#3b2d1d"    // main text
  },

  /* 3. BREAKFAST HOURS  (24-hour clock, guests can pick any minute in between) */
  serveFrom: "07:30",
  serveTo:   "09:30",
  maxGuests: 10,

  /* 4. HOW ORDERS REACH YOU */
  telegramToken:  "",    // 1) your bot token from @BotFather (see START-HERE.html, Part C)
  telegramChatId: "",    // 2) the kitchen chat number (the page's 📷 Photos panel has a "Find my chat ID" button)
  orderApi:       "",    // advanced, leave empty (only for the Confirm-button version)
  whatsapp:   "9607922338",        // backup: guest phone opens WhatsApp to this number (digits only, with country code). Empty = off
  reception:  "",        // shown to guests if something fails, e.g. "+960 123 4567"
  ntfyTopic:  "laskystay-c08f0437f5570ff0",    // ntfy app topic (a long private name). The admin page can make one for you.
  channels:   ["ntfy", "telegram"],   // which is tried first. If it fails, the next one is used automatically.
  staffPin:   "1234",    // PIN for the little "Photos" button (staff only). Change it!

  /* 5. YOUR MENU. Copy a block { ... }, to add a dish. Delete a block to remove one.
        photo: put a picture in the "photos" folder and write its name, e.g. "photos/pancake.jpg".
               Leave "" to show a drawing instead.
        kind:  which drawing to show when there is no photo:
               mashuni, continental, american, beans, devilled, pancake or plate
        extra: optional choice shown under the dish (e.g. toppings). Delete the line if not needed. */
  menu: [
    { id:"mashuni", name:"Maldivian Breakfast – Mashuni", desc:"Roshi, mashuni, omelet",
      kind:"mashuni", photo:"photos/mashuni.jpg" },
    { id:"continental", name:"Breakfast – Continental", desc:"Toasted bread, butter & jam, sausage, omelet",
      kind:"continental", photo:"photos/continental.jpg" },
    { id:"american", name:"Breakfast – American", desc:"Toasted bread, butter & jam, fried egg",
      kind:"american", photo:"photos/american.jpg" },
    { id:"beans", name:"Baked Beans", desc:"Baked beans, roshi, scrambled eggs",
      kind:"beans", photo:"photos/beans.jpg" },
    { id:"devilled", name:"Devilled Sausage", desc:"Devilled sausage, roshi, omelet",
      kind:"devilled", photo:"photos/devilled.jpg" },
    { id:"pancake", name:"Pancake", desc:"Pancake with pancake syrup or honey",
      kind:"pancake", photo:"photos/pancake.jpg", extra: ["Pancake syrup", "Honey"] }
  ],

  /* 6. YOUR DRINKS. Just write the names. (Photo is optional: {name:"Juice", photo:"photos/juice.jpg"}) */
  drinks: [
    "Milk tea", "Milk coffee", "Black tea", "Black coffee", "Packet coffee", "Juice"
  ]
};
