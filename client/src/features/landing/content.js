import { ChefHat, QrCode, Smartphone, Wallet } from 'lucide-react';
import menuShot from '../../assets/landing/customer-menu.jpg';
import dishShot from '../../assets/landing/dish-page.jpg';
import kitchenShot from '../../assets/landing/kitchen.jpg';
import payShot from '../../assets/landing/order-ready-pay.jpg';
import overviewShot from '../../assets/landing/owner-overview.jpg';
import { formatRupees } from '../../lib/format.js';
import { MONTHLY_PRICE, PLANS, pricePerMonth, TRIAL_DAYS } from '../../lib/plans.js';

const YEAR_PLAN = PLANS.find((plan) => plan.id === '1-year');

// The live demo is the menu of a real café on the live site. VITE_DEMO_MENU_URL can point it
// elsewhere: locally it points at the live site, because the local database has no such café.
export const DEMO_MENU_URL = import.meta.env.VITE_DEMO_MENU_URL || '/m/tiffin-table';

export const HERO_SHOT = {
  src: menuShot,
  alt: 'A café menu on a phone: category chips, dish cards with photos and prices, and a cart bar with View order',
};

export const PROMISES = ['No app for customers', 'No login or OTP', 'No commission'];

export const STEPS = [
  {
    icon: QrCode,
    title: 'Customer scans the QR',
    text: 'A poster on your menu board opens your menu on their phone. Nothing to install.',
  },
  {
    icon: Smartphone,
    title: 'Orders from their phone',
    text: 'Photos, categories, veg marks and sold-out dishes. Their first name is asked once.',
  },
  {
    icon: ChefHat,
    title: 'Kitchen sees it live',
    text: 'The order rings on your kitchen screen. Tap Ready once and their phone updates.',
  },
  {
    icon: Wallet,
    title: 'Pay after eating',
    text: 'UPI opens with the amount filled in, or they pay cash. The money goes to your UPI ID.',
  },
];

export const NUMBERS = [
  { value: '1 tap', label: 'for your staff per order' },
  { value: '3 taps', label: 'for the customer to order and pay' },
  { value: '0', label: 'apps to install' },
  { value: '0%', label: 'commission on your orders' },
];

export const SHOWCASE = [
  {
    kind: 'phone',
    image: dishShot,
    alt: 'Dish page on a phone with a large photo of chicken momos, the name, price, description, a quantity of 2 and Add to order',
    eyebrow: 'For your customers',
    title: 'A menu that makes people order',
    text: 'Your cover photo, logo and dish photos, in a menu that opens straight from the QR. Customers pick dishes, see the total and order in seconds.',
    points: [
      'Dish photos, categories and veg / non-veg marks',
      'Sold-out dishes switch off in one tap',
      'Name asked once, remembered on their phone',
    ],
  },
  {
    kind: 'tablet',
    image: kitchenShot,
    alt: 'Kitchen screen on a tablet with three order cards, each with a big order number, the customer name, the items and a green Ready button',
    eyebrow: 'For your kitchen',
    title: 'Every order, live on one screen',
    text: "New orders ring on any phone, tablet or laptop. One big Ready button per order, and the customer's phone updates by itself.",
    points: [
      'New orders appear instantly, with a sound',
      'One tap per order: Ready',
      'The screen stays on during service',
    ],
  },
  {
    kind: 'laptop',
    image: overviewShot,
    alt: "Owner dashboard on a laptop with today's orders, money collected in cash and UPI, the unpaid total, the order queue and menu cards with dish photos",
    eyebrow: 'For you',
    title: 'Your whole day at a glance',
    text: 'Orders today, money collected in cash and UPI, what is still unpaid and what is cooking, all updating live.',
    points: [
      "Today's orders and money, cash and UPI apart",
      'An unpaid list that keeps every order until it is paid',
      'Menu and sold-out switches in one place',
    ],
  },
  {
    kind: 'phone',
    image: payShot,
    alt: 'Order ready screen on a phone: Ready, please collect, then the pay panel with the total and Pay with UPI',
    eyebrow: 'Pay after eating',
    title: 'Paid the way small cafés already work',
    text: 'When the food is ready, the customer pays by UPI with the amount filled in, or in cash. The money goes straight to your UPI ID.',
    points: [
      'UPI app opens with the exact amount',
      'Cash at the counter works just as well',
      'No payment gateway and no commission',
    ],
  },
];

export const FAQS = [
  {
    question: 'Do customers need to install an app?',
    answer:
      "No. The QR opens your menu in the phone's browser. There is no login and no OTP; customers type their first name once.",
  },
  {
    question: 'What do I need in the kitchen?',
    answer:
      'Any phone, tablet or laptop with a browser. Open the kitchen screen, tap Turn on sound once, and keep it on the counter.',
  },
  {
    question: 'Where does the money go?',
    answer:
      "Straight from the customer's UPI app to your own UPI ID, or as cash at the counter. ScanServe never touches it and uses no payment gateway.",
  },
  {
    question: 'What if a customer leaves without paying?',
    answer:
      'Every ready order that is not paid stays on your Unpaid list, even the next day, so you always know who still has to pay.',
  },
  {
    question: 'Can I mark a dish as sold out?',
    answer: 'Yes, with one switch in your menu. Customers see it at once and cannot order it.',
  },
  {
    question: 'How much does it cost?',
    answer: `The first ${TRIAL_DAYS} days are free, with no payment details. After that it is ${formatRupees(MONTHLY_PRICE)} a month, or ${formatRupees(YEAR_PLAN.price)} for a whole year (${formatRupees(pricePerMonth(YEAR_PLAN))} a month). No commission on your orders. See Pricing for every plan.`,
  },
  {
    question: 'How do I start?',
    answer:
      'Create your café, add your dishes with photos and print the QR poster. Customers can order as soon as the poster is up.',
  },
];
