/* APS Fireworks landing page (index.html): the wording for the page.

   Where things are edited:
   - Phone, WhatsApp, address and hours: js/content.js, in "contact". Fill them in once there
     and both this page and themes.html pick them up.
   - What each firework is, what you see and how it is used: js/content.js, in "range".
   - Safety rules: js/content.js, in "safety".
   - Everything else on the landing page: this file. Edit the text between the quotes.

   This page takes enquiries only. Online sale of firecrackers is not allowed in India, so do
   not add prices with a buy button, a cart, a checkout or a payment link.
*/
window.APS_LANDING = {

  /* GARLAND CRACKERS (ladi / wala) SWITCH.
     Joined crackers were banned by the Supreme Court of India in its 2018 firecracker ruling,
     so they are left off this page. Change false to true only if you are sure you may
     lawfully show them. */
  showGarland: false,

  nav: { products: 'Fireworks', how: 'How it works', safety: 'Safety', contact: 'Contact' },

  hero: {
    /* \n starts a new line */
    headline: 'Choose your crackers here.\nCollect them at the shop.',
    line: 'Watch each kind of firework, add the ones you want to a list, and send the list to APS Fireworks on WhatsApp.',
    button: 'See the fireworks',
    pause: 'Pause film', play: 'Play film'
  },

  products: {
    title: 'Follow the fuse',
    intro: 'Scroll down and the fuse burns. Each firework goes off as the spark reaches it.',
    effectLabel: 'What you see',
    useLabel: 'How it is used',
    add: 'Add to enquiry',
    added: 'On your list',
    pause: 'Pause the film', play: 'Play the film',
    objectCaption: 'The cracker',
    filmNote: 'The films and pictures on this page are computer-made. They show each kind of firework, not a particular product, and are not recordings.',
    endTitle: 'That is the whole fuse',
    endLine: 'Open your list, check the quantities and send it to the shop.',
    endButton: 'Open enquiry list'
  },

  enquiry: {
    bar: 'Enquiry list',
    barNote: 'Enquiry only. You buy and pay at the shop.',
    title: 'Your enquiry list',
    empty: 'Your list is empty. Tap “Add to enquiry” next to any firework.',
    quantity: 'Quantity',
    less: 'One fewer', more: 'One more', remove: 'Remove',
    law: 'This sends an enquiry, not an order. Fireworks are not sold online. The shop confirms price and stock, and the sale is completed at the shop.',
    send: 'Send list on WhatsApp',
    copy: 'Copy list',
    copied: 'List copied',
    copyFailed: 'Could not copy. Select the text below and copy it.',
    noNumber: 'The shop’s WhatsApp number has not been added to this page yet. Copy your list and send it to the shop yourself.',
    close: 'Close',
    countOne: '1 kind of firework on your list', countMany: '{n} kinds of firework on your list',
    /* The message that is sent. {items} becomes one line per firework. */
    messageStart: 'Enquiry for APS Fireworks',
    messageEnd: 'Please tell me the price and what is in stock. I will collect from the shop.'
  },

  how: {
    title: 'How it works',
    steps: [
      { when: 'First', title: 'Choose', text: 'Watch the films and add the fireworks you want to your enquiry list. Set how many of each.' },
      { when: 'Then', title: 'Send the list', text: 'Send the list to the shop on WhatsApp. The shop replies with the price and what is in stock.' },
      { when: 'At the shop', title: 'Collect and pay', text: 'Come to the shop, see the fireworks and pay there. Nothing is bought or paid for on this website.' }
    ]
  },

  faq: {
    title: 'Questions',
    items: [
      { q: 'Can I buy and pay on this website?', a: 'No. Online sale of firecrackers is not allowed in India. This page only sends an enquiry. You buy and pay at the shop.' },
      { q: 'What happens when I send my list?', a: 'WhatsApp opens with your list written out as a message to the shop. Nothing is ordered. The shop replies to you there or by phone.' },
      { q: 'Why are there no prices here?', a: 'This page does not list prices. Send your list and ask the shop for the price and what is in stock.' },
      { q: 'Are the films real recordings?', a: 'No. They are computer-made pictures that show how each kind of firework behaves. Sizes, colours and effects of the actual products differ, so ask at the shop.' },
      { q: 'When and where may I use fireworks?', a: 'Only during the hours and in the places your local authority allows. Rules differ from place to place, so check before you buy.' },
      { q: 'Does my list stay on this phone?', a: 'Yes. The list is kept in this browser on your device so it is still there if you come back. It goes to the shop only when you send it.' }
    ]
  },

  contact: { title: 'Find the shop', intro: 'Call or message to ask what is in stock.' },

  footer: {
    line: 'Fireworks are sold for use by adults. Follow the instructions on every pack.',
    law: 'No online sales. This website takes enquiries only.',
    themes: 'See the ten earlier designs'
  },

  ui: { skip: 'Skip to the fireworks', noscript: 'APS Fireworks sells rockets, flower pots, ground chakkars, sparklers and multi-shot cakes. This page takes enquiries only; sales are completed at the shop. Turn on JavaScript to see the full page.' }
};
