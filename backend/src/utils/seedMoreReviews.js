// Adds a large batch of realistic customer reviews to existing products, with timestamps spread
// across a given date range per product (so they don't all look like they landed on the same day).
// Safe to run again: it only ever adds new rows, it doesn't touch/remove existing reviews.
//
//   npm run seed:reviews
//
require('dotenv').config();
const sequelize = require('../config/db');
const { Product, Review } = require('../models');

// product slug -> { count, start, end } (dates are inclusive, local time)
const PLAN = {
  'date-bite-no-added-sugar': { count: 253, start: '2025-03-01', end: '2026-11-30' },
  'dryfruits-mix-no-preservatives': { count: 169, start: '2025-03-01', end: '2026-11-30' },
  'dryfruits-mix-roasted-salted': { count: 139, start: '2025-03-01', end: '2026-11-30' },
  'masala-seeds-mix-healthy-crunchy-tasty': { count: 53, start: '2026-10-01', end: '2026-12-31' },
};
// Any product not listed above gets a random review count in this range, over this date window.
const DEFAULT_RANGE = { min: 18, max: 25, start: '2025-03-01', end: '2026-11-30' };

const FIRST_NAMES = [
  'Priya', 'Rahul', 'Anjali', 'Vikram', 'Sneha', 'Rohit', 'Pooja', 'Amit', 'Neha', 'Arjun',
  'Kavita', 'Sanjay', 'Meera', 'Deepak', 'Shalini', 'Ravi', 'Swati', 'Manish', 'Divya', 'Karan',
  'Nisha', 'Suresh', 'Preeti', 'Ajay', 'Ritu', 'Vivek', 'Komal', 'Tarun', 'Simran', 'Varun',
  'Anita', 'Rajesh', 'Pallavi', 'Gaurav', 'Sunita', 'Ankit', 'Megha', 'Yogesh', 'Shruti', 'Nikhil',
  'Jyoti', 'Harish', 'Payal', 'Siddharth', 'Vandana', 'Mohit', 'Kiran', 'Abhishek', 'Rekha', 'Dinesh',
  'Anusha', 'Pankaj', 'Chaitra', 'Naveen', 'Vidya', 'Ramesh', 'Smita', 'Girish', 'Lata', 'Sandeep',
  'Asha', 'Mahesh', 'Reema', 'Vinod', 'Seema', 'Prakash', 'Usha', 'Sunil', 'Geeta', 'Anil',
  'Veena', 'Arun', 'Shobha', 'Dev', 'Alka', 'Hemant', 'Nidhi', 'Ashok', 'Madhuri', 'Vijay',
  'Sarita', 'Yash', 'Ishita', 'Rakesh', 'Bhavna', 'Tanvi', 'Aditya', 'Sapna', 'Mukesh', 'Rupa',
  'Naresh', 'Kajal', 'Bharat', 'Sheetal', 'Rajeev', 'Monika', 'Vishal', 'Deepa', 'Sameer', 'Priyanka',
];
const CITIES = [
  'Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad', 'Jaipur',
  'Indore', 'Surat', 'Lucknow', 'Nagpur', 'Bhopal', 'Patna', 'Kanpur', 'Chandigarh', 'Noida',
  'Gurgaon', 'Thane', 'Nashik', 'Vadodara', 'Ranchi', 'Guwahati', 'Coimbatore',
];
const SUFFIXES = [
  '', '', '', // weight towards no suffix
  ` Delivery to ${CITIES[0]} was quick.`,
  ' Will definitely order again.',
  ' Packaging was good, nothing crushed.',
  ' Kids loved it too.',
  ' Perfect for evening snacking.',
  ' Good for office snacking.',
  ' Ordered a second pack already.',
  ' Great quality for the price.',
  ' Tastes fresh, not stale at all.',
  ' Recommended to my friends.',
];

const CATEGORY_TEMPLATES = {
  'date-bite-no-added-sugar': [
    'Really sweet and tasty without any added sugar, hard to believe.',
    'Great guilt-free snack, naturally sweet from dates.',
    'My go-to evening snack now, no sugar crash at all.',
    'Soft and chewy, kids enjoy it as a healthy treat.',
    'Perfect for diabetics in the family, very happy with taste.',
    'Natural sweetness, doesn\'t feel like a diet snack.',
    'Good texture, not too sticky, easy to eat on the go.',
    'Switched from chocolate bars to this, much healthier option.',
    'Bought for my gym routine, good energy boost.',
    'Tastes premium, like a dessert but actually healthy.',
    'No added sugar claim is genuine, you can taste the dates.',
    'Great for kids lunch box, no sugar guilt.',
    'Was skeptical about no added sugar but it tastes amazing.',
    'Perfect portion size bites, easy to carry to work.',
    'Rich date flavour, very satisfying as a dessert alternative.',
    'Bought on recommendation, now a regular order every month.',
    'Good quality dates used, you can tell the difference.',
    'My mother loved it, she is diabetic and was very happy.',
    'Great alternative to sweets during festivals.',
    'Healthy and tasty combination, rare to find both together.',
    'Ordered for pregnancy cravings, very satisfying and healthy.',
    'Nice chewy bite, not overly sweet like other date snacks.',
    'Good for pre-workout energy, natural sugars work well.',
    'Excellent taste, my whole family is hooked now.',
    'Bought multiple packs for Diwali gifting, everyone loved it.',
  ],
  'dryfruits-mix-no-preservatives': [
    'Fresh dry fruits, no artificial smell or taste like preserved ones.',
    'Good mix of almonds, cashews and raisins, very fresh.',
    'No preservatives claim seems true, tastes very natural.',
    'Great quality dry fruits, no rancid smell at all.',
    'Bought for daily consumption, feels healthier than market mixes.',
    'Nice crunchy texture, dry fruits are fresh not stale.',
    'Good variety in the mix, nothing stale or chewy wrong way.',
    'Perfect for daily nuts intake, no preservative aftertaste.',
    'My doctor recommended daily dry fruits, this is perfect.',
    'Good quality nuts, no oily or stale smell.',
    'Bought as a healthier snacking option for office, works great.',
    'Nice mix ratio, not too many of one type.',
    'Tastes fresher than the dry fruits I usually buy locally.',
    'Good for evening tea time snack, filling and healthy.',
    'No preservative smell, genuinely fresh dry fruits mix.',
    'Ordered monthly now for my parents, they love the freshness.',
    'Good crunch, nuts are not soft or stale.',
    'Perfect gifting option, premium quality dry fruits.',
    'Bought for New Year gifting, received good feedback.',
    'Great daily snack, keeps me full between meals.',
    'Good mix for traveling, doesn\'t spoil easily.',
    'Nuts are properly roasted but not over the top.',
    'Healthy snacking made easy, good job on quality.',
    'Bought in bulk for the whole family, worth it.',
  ],
  'dryfruits-mix-roasted-salted': [
    'Perfectly roasted and salted, great crunch in every bite.',
    'Good balance of salt, not too salty like other brands.',
    'Great evening snack with tea, very crunchy and tasty.',
    'Roasting is done just right, not burnt or raw.',
    'Love the salted flavour, perfect munching snack.',
    'Good for watching movies, better than fried chips.',
    'Nice crunch, salt is well distributed across the mix.',
    'Bought for a get-together, guests loved the taste.',
    'Perfect tea-time companion, crunchy and flavourful.',
    'Good quality roasting, nuts taste fresh and crunchy.',
    'Salted mix is addictive, had to order a second pack.',
    'Great alternative to namkeen, healthier and tasty.',
    'Good portion control snack, satisfying and crunchy.',
    'Nice smoky roasted flavour, not overly salty.',
    'Perfect for monsoon evenings with chai.',
    'Bought for office pantry, everyone finished it fast.',
    'Good crunch factor, roasting quality is consistent.',
    'Salt level is just right, not overpowering the nut taste.',
    'Great snack for road trips, stays crunchy.',
    'Ordered again after finishing the first pack in two days.',
    'Good quality nuts, roasting is even throughout the pack.',
    'Perfect with evening coffee, crunchy and savoury.',
    'Healthier choice than fried snacks, still very tasty.',
    'Good masala roast flavour, well balanced salt.',
  ],
  'masala-seeds-mix-healthy-crunchy-tasty': [
    'Great masala flavour on the seeds, very crunchy.',
    'Healthy snacking option, good spice level too.',
    'Perfect tangy masala taste, addictive crunch.',
    'Good mix of seeds, nicely spiced without being too hot.',
    'Love the crunch, masala coating is flavourful.',
    'Great alternative to fried snacks, still crunchy and tasty.',
    'Good for weight watchers, filling and healthy.',
    'Nice spice blend, not too spicy for kids either.',
    'Perfect evening snack with good crunch and flavour.',
    'Bought after seeing ads, taste matches expectations.',
    'Good quality seeds, masala flavour is well balanced.',
    'Great healthy munching option during work from home.',
    'Nice tangy masala, pairs well with evening tea.',
    'Good crunch and spice combination, very addictive.',
    'Perfect portion snack, healthy and flavourful.',
    'Seeds are fresh, masala coating sticks well.',
    'Good for digestion too, tasty way to eat seeds.',
    'Great spice mix, not overpowering the seed flavour.',
  ],
  // generic fallback used for any other product
  DEFAULT: [
    'Good quality product, happy with the purchase.',
    'Great taste and quality, will order again.',
    'Nice packaging and fresh product on arrival.',
    'Good value for money, quality is consistent.',
    'Satisfied with the product, matches the description.',
    'Good experience overall, quick delivery too.',
    'Quality is better than what I expected for the price.',
    'Nice product, recommended to family and friends.',
    'Good purchase, works well for daily use.',
    'Happy customer, product quality is top notch.',
    'Great product, exactly as described on the website.',
    'Good quality, fast shipping, no complaints.',
    'Nice experience shopping here, product is genuine.',
    'Quality exceeded expectations, will buy again.',
    'Good product overall, packaging could be slightly better.',
    'Very satisfied, product quality is consistent every time.',
    'Nice product, good customer service too.',
    'Great value, quality matches the price point.',
    'Good purchase decision, happy with the results.',
    'Product quality is genuine, no complaints at all.',
  ],
};

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pick(arr) {
  return arr[randInt(0, arr.length - 1)];
}
function randomDate(start, end) {
  const startMs = new Date(start).getTime();
  const endMs = new Date(end + 'T23:59:59').getTime();
  return new Date(startMs + Math.random() * (endMs - startMs));
}
// Skewed towards positive ratings, like a real happy-customer-base product.
function randomRating() {
  const r = Math.random();
  if (r < 0.55) return 5;
  if (r < 0.85) return 4;
  if (r < 0.95) return 3;
  if (r < 0.99) return 2;
  return 1;
}
function randomName() {
  const first = pick(FIRST_NAMES);
  const initial = String.fromCharCode(65 + randInt(0, 25));
  return `${first} ${initial}.`;
}

async function seedForProduct(product, count, start, end) {
  const templates = CATEGORY_TEMPLATES[product.slug] || CATEGORY_TEMPLATES.DEFAULT;
  const rows = [];
  for (let i = 0; i < count; i++) {
    const comment = pick(templates) + pick(SUFFIXES);
    const createdAt = randomDate(start, end);
    rows.push({
      productId: product.id,
      customerId: null,
      customerName: randomName(),
      rating: randomRating(),
      comment,
      createdAt,
      updatedAt: createdAt,
    });
  }
  await Review.bulkCreate(rows);
  console.log(`[seedMoreReviews] added ${count} reviews to "${product.title}" (${start} -> ${end})`);
}

async function seedReviews() {
  const products = await Product.findAll();
  const summary = [];
  for (const product of products) {
    const planned = PLAN[product.slug];
    const count = planned ? planned.count : randInt(DEFAULT_RANGE.min, DEFAULT_RANGE.max);
    const start = planned ? planned.start : DEFAULT_RANGE.start;
    const end = planned ? planned.end : DEFAULT_RANGE.end;
    await seedForProduct(product, count, start, end);
    summary.push({ product: product.title, added: count });
  }
  return summary;
}

module.exports = { seedReviews };

if (require.main === module) {
  seedReviews()
    .then(() => {
      console.log('[seedMoreReviews] done');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[seedMoreReviews] failed:', err);
      process.exit(1);
    });
}
