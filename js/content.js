/* APS Fireworks — everything the site says lives in this one object.
   Edit the text between the quotes, save, and reload the page. Nothing else needs to change.

   CONTACT DETAILS: fill in the empty quotes below. While a value is empty the page shows a
   neutral "to be added" line; once filled in it turns into a working link.
     phone     e.g. "+91 98765 43210"   (becomes a tap-to-call link)
     whatsapp  e.g. "+91 98765 43210"   (becomes a wa.me chat link)
     email     e.g. "hello@example.com"
     address   e.g. "12 Example Road, Town, State 600001"   (use \n for a new line)
     mapLink   a Google Maps share link for the shop (optional)
     hours     e.g. "Monday to Saturday, 9 am to 8 pm"
*/
window.APS_CONTENT = {
  name: 'APS Fireworks',
  description: 'APS Fireworks sells rockets, flower pots, ground chakkars, sparklers, garland crackers and multi-shot cakes.',

  contact: {
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    mapLink: '',
    hours: ''
  },

  nav: { range: 'The range', safety: 'Safety', contact: 'Contact' },

  /* One headline and one line per theme. The key is the theme's hash name. */
  hero: {
    button: 'See the range',
    hint: 'Tap the picture to launch a firework',
    themes: {
      'cracker-label': { headline: 'Rockets, chakkars and sparklers by the box', line: 'APS Fireworks stocks six kinds of firework for festivals, weddings and family celebrations.' },
      'temple-night': { headline: 'For the night the whole town looks up', line: 'Rockets, flower pots, chakkars, sparklers, garlands and cakes from APS Fireworks.' },
      'diya-courtyard': { headline: 'After the lamps are lit, the flower pots', line: 'APS Fireworks sells the fireworks for the courtyard, the street and the sky above it.', hint: 'Tap the floor to light a flower pot' },
      'still-water': { headline: 'One rocket, and a quiet sky', line: 'APS Fireworks. Six kinds of firework, chosen in your own time.', hint: 'Tap the sky to launch a firework' },
      'rooftop-city': { headline: 'The whole terrace is watching', line: 'Rockets and multi-shot cakes for the sky, chakkars and flower pots for the ground. All at APS Fireworks.', hint: 'Tap the sky to launch a firework' },
      'paper-sky': { headline: 'A box of colour for the open sky', line: 'APS Fireworks sells rockets, flower pots, chakkars, sparklers, garlands and cakes.' },
      'chakkar': { headline: 'Light it. Step back. Watch it spin.', line: 'Ground chakkars and five more kinds of firework from APS Fireworks.', hint: 'Tap the ground to start another one' },
      'showroom': { headline: 'Six kinds of firework, one counter', line: 'APS Fireworks keeps rockets, flower pots, ground chakkars, sparklers, garland crackers and multi-shot cakes.', hint: 'Tap the window to launch a firework' },
      'silver-screen': { headline: 'Tonight the sky is the feature', line: 'APS Fireworks presents rockets, flower pots, chakkars, sparklers, garlands and cakes.', hint: 'Tap the screen to launch a firework' },
      'mela-dusk': { headline: 'Every fair ends with fireworks', line: 'Take some home from APS Fireworks: rockets, flower pots, chakkars, sparklers, garlands and cakes.', hint: 'Tap the sky to launch a firework' }
    }
  },

  range: {
    title: 'The range',
    intro: 'Six kinds of firework. Pick one to turn it round and see what it does.',
    dragHint: 'Drag sideways to turn the model',
    effectLabel: 'What you see',
    useLabel: 'How it is used',
    ask: 'Ask about sizes and prices',
    products: [
      {
        id: 'rocket', name: 'Rockets',
        what: 'A paper tube on a long stick. It climbs fast and breaks open high in the air.',
        effect: 'A streak going up, then a round burst of coloured stars.',
        use: 'Stood upright in a launch tube on open ground, well away from buildings, trees and wires.'
      },
      {
        id: 'flowerpot', name: 'Flower pots',
        what: 'A cone that stands on the ground. Also called anar.',
        effect: 'A fountain of sparks that rises from the tip and falls back like a flower opening.',
        use: 'Set on flat, hard ground. Light the tip at arm’s length and step back.'
      },
      {
        id: 'chakkar', name: 'Ground chakkars',
        what: 'A flat coil that lies on the ground. Also called a ground spinner.',
        effect: 'It spins on the spot and throws a wheel of sparks across the floor.',
        use: 'Laid flat on smooth, level ground with clear space all round it.'
      },
      {
        id: 'sparkler', name: 'Sparklers',
        what: 'A wire coated for most of its length, held by the bare end.',
        effect: 'A small crackling ball of sparks that works slowly down the wire.',
        use: 'Held at arm’s length, one at a time. The wire stays hot afterwards, so it goes straight into water.'
      },
      {
        id: 'garland', name: 'Garland crackers',
        what: 'Many small crackers joined on one fuse. Also called a ladi or a wala.',
        effect: 'A fast run of bangs and flashes from one end of the string to the other.',
        use: 'Laid out straight on open ground, lit from one end, with everyone standing well back.'
      },
      {
        id: 'cake', name: 'Multi-shot cakes',
        what: 'A box of tubes joined to a single fuse.',
        effect: 'One shot after another into the air, each ending in its own burst.',
        use: 'Placed flat on firm ground, the right way up, and lit once. Nobody leans over it.'
      }
    ]
  },

  safety: {
    title: 'Use them safely',
    intro: 'Fireworks burn very hot and can injure. These rules apply to everything we sell.',
    rules: [
      { title: 'An adult lights it', text: 'Children watch from a distance, with an adult beside them.' },
      { title: 'Outdoors, with clear space', text: 'Use open ground away from houses, vehicles, dry grass and overhead wires. Never light fireworks indoors.' },
      { title: 'Water or sand within reach', text: 'Keep a full bucket of water or sand next to you before you light anything.' },
      { title: 'One at a time, at arm’s length', text: 'Light a single firework with your arm stretched out, then step well back straight away.' },
      { title: 'Never relight a dud', text: 'If one does not go off, leave it alone for a while, then soak it in water. Do not try again.' },
      { title: 'Cotton clothes, covered feet', text: 'Wear close-fitting cotton and closed shoes. Loose or synthetic clothing catches fire easily.' },
      { title: 'Hold nothing but a sparkler', text: 'Never hold a lit firework in your hand, and never point or throw one at anybody.' },
      { title: 'Children and pets stay back', text: 'Keep small children and animals well away. Pets are calmer indoors.' },
      { title: 'Follow local timings', text: 'Use fireworks only during the hours and in the places your local authority allows.' }
    ],
    note: 'Read and follow the instructions printed on each pack.'
  },

  contactSection: {
    title: 'Contact',
    intro: 'Call or message to ask what is in stock.',
    labels: { phone: 'Phone', whatsapp: 'WhatsApp', email: 'Email', address: 'Shop address', hours: 'Opening hours' },
    blank: { phone: 'Phone number to be added', whatsapp: 'WhatsApp number to be added', email: 'Email address to be added', address: 'Shop address to be added', hours: 'Opening hours to be added' },
    whatsappText: 'Message on WhatsApp',
    mapText: 'Open in Maps'
  },

  footer: {
    line: 'Fireworks are sold for use by adults. Follow the instructions on every pack.',
    themeNote: 'This page is shown in ten designs. Use the bar at the bottom of the screen to compare them.'
  },

  ui: {
    skip: 'Skip to the range',
    prev: 'Previous design', next: 'Next design', choose: 'Choose a design', close: 'Close',
    themeOf: 'Design {n} of {total}',
    noWebgl: 'The 3D pictures need WebGL, which this browser has turned off. Everything else on the page works.'
  }
};
