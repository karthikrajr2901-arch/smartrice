const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Product = require('./models/Product');
const Cart = require('./models/Cart');

const RICE_PRICES_PER_KG = {
  '1': 135, // Royal Premium Basmati
  '2': 115, // Healthy Organic Brown
  '3': 68,  // Classic Sona Masuri
  '4': 64,  // Boiled Ponni Rice
  '5': 58,  // Soft Idli Rice
  '6': 145, // Aromatic Seeraga Samba
  '7': 175, // Organic Basmati Gold
  '8': 56,  // Everyday Sona Masuri
  '9': 88,  // Organic Sona Masuri Rice
  '10': 84, // Organic Ponni Rice
  '11': 125,// Organic Hand-Pounded Rice
  '12': 62, // Raw Ponni Rice
  '13': 78, // Kerala Matta Rice
  '14': 48, // IR64 Parboiled Rice
  '15': 72, // Premium HMT Rice
};

const CHIPPAM_VARIETIES = [
  { baseId: 16, label: 'Ponni Rice', variety: 'Ponni', perKg: RICE_PRICES_PER_KG['4'], image: '/images/sona.jpg', isOrganic: false, rating: 4.8, smartScore: 91 },
  { baseId: 18, label: 'Basmati Rice', variety: 'Basmati', perKg: RICE_PRICES_PER_KG['1'], image: '/images/basmati.jpg', isOrganic: false, rating: 4.9, smartScore: 95 },
  { baseId: 20, label: 'Sona Masuri Rice', variety: 'Sona Masuri', perKg: RICE_PRICES_PER_KG['3'], image: '/images/sona.jpg', isOrganic: false, rating: 4.7, smartScore: 89 },
  { baseId: 22, label: 'Brown Rice', variety: 'Brown Rice', perKg: RICE_PRICES_PER_KG['2'], image: '/images/brown.jpg', isOrganic: true, rating: 4.9, smartScore: 97 },
  { baseId: 24, label: 'Idli Rice', variety: 'Idli Rice', perKg: RICE_PRICES_PER_KG['5'], image: '/images/idli.jpg', isOrganic: false, rating: 4.7, smartScore: 86 },
  { baseId: 26, label: 'Seeraga Samba Rice', variety: 'Seeraga Samba', perKg: RICE_PRICES_PER_KG['6'], image: '/images/seeraga.jpg', isOrganic: false, rating: 4.9, smartScore: 94 },
  { baseId: 28, label: 'HMT Rice', variety: 'HMT Rice', perKg: RICE_PRICES_PER_KG['15'], image: '/images/sona.jpg', isOrganic: false, rating: 4.7, smartScore: 89 },
  { baseId: 30, label: 'IR64 Rice', variety: 'IR64 Rice', perKg: RICE_PRICES_PER_KG['14'], image: '/images/idli.jpg', isOrganic: false, rating: 4.5, smartScore: 84 },
  { baseId: 32, label: 'Matta Rice', variety: 'Matta Rice', perKg: RICE_PRICES_PER_KG['13'], image: '/images/brown.jpg', isOrganic: false, rating: 4.8, smartScore: 91 },
  { baseId: 34, label: 'Hand-Pounded Rice', variety: 'Hand-Pounded', perKg: RICE_PRICES_PER_KG['11'], image: '/images/brown.jpg', isOrganic: true, rating: 4.9, smartScore: 96 },
  { baseId: 36, label: 'Organic Rice', variety: 'Organic Rice', perKg: RICE_PRICES_PER_KG['9'], image: '/images/sona.jpg', isOrganic: true, rating: 4.8, smartScore: 93 },
];

const RICE_CHIPPAM_PRODUCTS = CHIPPAM_VARIETIES.flatMap((cfg) => [
  {
    id: String(cfg.baseId),
    name: `${cfg.label} - 25 KG Rice Chippam`,
    variety: cfg.variety,
    category: 'Rice Chippam',
    unit: 'bag',
    price: cfg.perKg * 25,
    rating: cfg.rating,
    reviewsCount: 160,
    smartScore: cfg.smartScore,
    scoreBreakdown: { quality: 92, taste: 90, health: cfg.isOrganic ? 95 : 85, value: 94, popularity: 90 },
    isOrganic: cfg.isOrganic,
    popularity: 90,
    image: cfg.image,
    description: `25 KG Rice Chippam bulk family sack of ${cfg.label} (₹${cfg.perKg}/kg). Ideal for monthly household storage and small gatherings.`,
    stock: 90,
    characteristics: { length: 'Standard', aroma: 'Fresh Harvest', texture: 'Consistent' },
    bestUses: ['Monthly Family Stock', 'Daily Meals', 'Functions'],
  },
  {
    id: String(cfg.baseId + 1),
    name: `${cfg.label} - 75 KG Rice Chippam`,
    variety: cfg.variety,
    category: 'Rice Chippam',
    unit: 'bag',
    price: cfg.perKg * 75,
    rating: cfg.rating,
    reviewsCount: 115,
    smartScore: cfg.smartScore,
    scoreBreakdown: { quality: 93, taste: 90, health: cfg.isOrganic ? 95 : 85, value: 98, popularity: 88 },
    isOrganic: cfg.isOrganic,
    popularity: 88,
    image: cfg.image,
    description: `75 KG Rice Chippam wholesale jumbo sack of ${cfg.label} (₹${cfg.perKg}/kg). Ideal for catering, hotels, hostels, and large joint families.`,
    stock: 60,
    characteristics: { length: 'Standard', aroma: 'Fresh Harvest', texture: 'Consistent' },
    bestUses: ['Catering', 'Hotels & Hostels', 'Bulk Storage'],
  },
]);

const INITIAL_PRODUCTS = [
  {
    id: '1',
    name: 'Royal Premium Basmati',
    variety: 'Basmati',
    category: 'Basmati',
    price: RICE_PRICES_PER_KG['1'],
    rating: 4.8,
    reviewsCount: 342,
    smartScore: 95,
    scoreBreakdown: { quality: 98, taste: 96, health: 85, value: 88, popularity: 95 },
    isOrganic: false,
    popularity: 90,
    image: '/images/basmati.jpg',
    description: 'Aged to perfection, our Royal Premium Basmati Rice offers exceptionally long grains, fluffy texture, and a captivating aroma. Sourced directly from the foothills of the Himalayas.',
    stock: 120,
    characteristics: { length: 'Long Grain', aroma: 'Highly Aromatic', texture: 'Fluffy & Non-sticky' },
    bestUses: ['Biryani', 'Pulao', 'Fried Rice', 'Everyday Meals'],
  },
  {
    id: '2',
    name: 'Healthy Organic Brown',
    variety: 'Brown Rice',
    category: 'Organic Rice',
    price: RICE_PRICES_PER_KG['2'],
    rating: 4.9,
    reviewsCount: 215,
    smartScore: 98,
    scoreBreakdown: { quality: 99, taste: 85, health: 99, value: 85, popularity: 90 },
    isOrganic: true,
    popularity: 85,
    image: '/images/brown.jpg',
    description: '100% certified organic brown rice, packed with essential nutrients, fiber, and a nutty flavor. Perfect for health-conscious individuals.',
    stock: 50,
    characteristics: { length: 'Medium Grain', aroma: 'Nutty', texture: 'Chewy' },
    bestUses: ['Salads', 'Grain Bowls', 'Healthy Sides'],
  },
  {
    id: '3',
    name: 'Classic Sona Masuri',
    variety: 'Sona Masuri',
    category: 'Sona Masuri',
    price: RICE_PRICES_PER_KG['3'],
    rating: 4.5,
    reviewsCount: 840,
    smartScore: 88,
    scoreBreakdown: { quality: 86, taste: 89, health: 84, value: 95, popularity: 95 },
    isOrganic: false,
    popularity: 95,
    image: '/images/sona.jpg',
    description: 'Light, aromatic, and premium quality Sona Masuri rice. It is an excellent choice for daily consumption and pairs beautifully with South Indian curries.',
    stock: 200,
    characteristics: { length: 'Medium Grain', aroma: 'Mild', texture: 'Soft' },
    bestUses: ['Daily Meals', 'Curries', 'Pongal'],
  },
  {
    id: '4',
    name: 'Boiled Ponni Rice',
    variety: 'Ponni',
    category: 'Ponni',
    price: RICE_PRICES_PER_KG['4'],
    rating: 4.3,
    reviewsCount: 150,
    smartScore: 85,
    scoreBreakdown: { quality: 84, taste: 85, health: 88, value: 92, popularity: 82 },
    isOrganic: false,
    popularity: 80,
    image: '/images/sona.jpg',
    description: 'Traditional Ponni boiled rice, known for its excellent taste and health benefits. Parboiled to retain maximum nutritional value.',
    stock: 80,
    characteristics: { length: 'Short Grain', aroma: 'Earthy', texture: 'Firm' },
    bestUses: ['South Indian Meals', 'Idli/Dosa Batter Add-in'],
  },
  {
    id: '5',
    name: 'Soft Idli Rice',
    variety: 'Idli Rice',
    category: 'Idli Rice',
    price: RICE_PRICES_PER_KG['5'],
    rating: 4.6,
    reviewsCount: 420,
    smartScore: 82,
    scoreBreakdown: { quality: 85, taste: 80, health: 82, value: 96, popularity: 88 },
    isOrganic: false,
    popularity: 88,
    image: '/images/idli.jpg',
    description: 'Specially milled short-grain rice ideal for making soft, fluffy idlis and crispy dosas. Ferments exceptionally well.',
    stock: 300,
    characteristics: { length: 'Short & Plump', aroma: 'Neutral', texture: 'Sticky when ground' },
    bestUses: ['Idli', 'Dosa', 'Appam'],
  },
  {
    id: '6',
    name: 'Aromatic Seeraga Samba',
    variety: 'Seeraga Samba',
    category: 'Seeraga Samba',
    price: RICE_PRICES_PER_KG['6'],
    rating: 4.7,
    reviewsCount: 290,
    smartScore: 92,
    scoreBreakdown: { quality: 96, taste: 98, health: 84, value: 78, popularity: 90 },
    isOrganic: false,
    popularity: 75,
    image: '/images/seeraga.jpg',
    description: 'The prized Seeraga Samba rice, famous in South India for biryanis. Tiny grains resembling cumin seeds, packed with immense flavor and a distinct aroma.',
    stock: 45,
    characteristics: { length: 'Very Short (Ovate)', aroma: 'Highly Distinctive', texture: 'Fluffy & Flavor-absorbing' },
    bestUses: ['Ambur Biryani', 'Dindigul Biryani', 'Pulao'],
  },
  {
    id: '7',
    name: 'Organic Basmati Gold',
    variety: 'Basmati',
    category: 'Organic Rice',
    price: RICE_PRICES_PER_KG['7'],
    rating: 5.0,
    reviewsCount: 180,
    smartScore: 99,
    scoreBreakdown: { quality: 100, taste: 98, health: 96, value: 85, popularity: 94 },
    isOrganic: true,
    popularity: 92,
    image: '/images/basmati.jpg',
    description: 'Our finest organic basmati rice, grown without synthetic pesticides. Enjoy the pure, authentic taste of nature.',
    stock: 20,
    characteristics: { length: 'Extra Long Grain', aroma: 'Intensely Aromatic', texture: 'Fluffy & Separate' },
    bestUses: ['Special Occasions', 'Biryani', 'Gourmet Dishes'],
  },
  {
    id: '8',
    name: 'Everyday Sona Masuri',
    variety: 'Sona Masuri',
    category: 'Sona Masuri',
    price: RICE_PRICES_PER_KG['8'],
    rating: 4.2,
    reviewsCount: 650,
    smartScore: 78,
    scoreBreakdown: { quality: 75, taste: 78, health: 76, value: 92, popularity: 98 },
    isOrganic: false,
    popularity: 98,
    image: '/images/sona.jpg',
    description: 'Budget-friendly, high-quality Sona Masuri rice perfect for everyday cooking and large families.',
    stock: 500,
    characteristics: { length: 'Medium Grain', aroma: 'Mild', texture: 'Soft' },
    bestUses: ['Daily Meals', 'Curries'],
  },
  {
    id: '9',
    name: 'Organic Sona Masuri Rice',
    variety: 'Sona Masuri',
    category: 'Organic Rice',
    price: RICE_PRICES_PER_KG['9'],
    rating: 4.8,
    reviewsCount: 120,
    smartScore: 92,
    scoreBreakdown: { quality: 95, taste: 90, health: 96, value: 85, popularity: 90 },
    isOrganic: true,
    popularity: 88,
    image: '/images/sona.jpg',
    description: '100% certified organic Sona Masuri. Light and aromatic, perfect for healthy daily meals without chemical residues.',
    stock: 150,
    characteristics: { length: 'Medium Grain', aroma: 'Mild', texture: 'Soft' },
    bestUses: ['Daily Meals', 'Healthy Curries'],
  },
  {
    id: '10',
    name: 'Organic Ponni Rice',
    variety: 'Ponni',
    category: 'Organic Rice',
    price: RICE_PRICES_PER_KG['10'],
    rating: 4.6,
    reviewsCount: 95,
    smartScore: 89,
    scoreBreakdown: { quality: 90, taste: 88, health: 95, value: 87, popularity: 82 },
    isOrganic: true,
    popularity: 80,
    image: '/images/sona.jpg',
    description: 'Organically grown traditional Ponni rice. Parboiled carefully to retain nutrients and deliver a perfect healthy meal.',
    stock: 200,
    characteristics: { length: 'Short Grain', aroma: 'Earthy', texture: 'Firm' },
    bestUses: ['South Indian Meals', 'Diabetic Friendly Diets'],
  },
  {
    id: '11',
    name: 'Organic Hand-Pounded Rice',
    variety: 'Hand-Pounded',
    category: 'Organic Rice',
    price: RICE_PRICES_PER_KG['11'],
    rating: 4.9,
    reviewsCount: 310,
    smartScore: 97,
    scoreBreakdown: { quality: 98, taste: 92, health: 100, value: 80, popularity: 85 },
    isOrganic: true,
    popularity: 85,
    image: '/images/brown.jpg',
    description: 'Authentic hand-pounded organic rice. Retains the highly nutritious bran layer, offering an earthy flavor and incredible health benefits.',
    stock: 60,
    characteristics: { length: 'Medium Grain', aroma: 'Earthy & Nutty', texture: 'Chewy' },
    bestUses: ['Traditional Meals', 'Health Bowls', 'Kanji'],
  },
  {
    id: '12',
    name: 'Raw Ponni Rice',
    variety: 'Ponni',
    category: 'Ponni',
    price: RICE_PRICES_PER_KG['12'],
    rating: 4.4,
    reviewsCount: 134,
    smartScore: 86,
    scoreBreakdown: { quality: 85, taste: 88, health: 80, value: 92, popularity: 84 },
    isOrganic: false,
    popularity: 82,
    image: '/images/sona.jpg',
    description: 'Finely milled raw Ponni rice with a bright white appearance. Cooks quickly and pairs wonderfully with traditional curries, pongal, and tamarind rice.',
    stock: 180,
    characteristics: { length: 'Medium-Short', aroma: 'Mild', texture: 'Soft' },
    bestUses: ['Daily Meals', 'Tamarind Rice', 'Pongal'],
  },
  {
    id: '13',
    name: 'Kerala Matta Rice',
    variety: 'Matta Rice',
    category: 'Matta Rice',
    price: RICE_PRICES_PER_KG['13'],
    rating: 4.7,
    reviewsCount: 205,
    smartScore: 91,
    scoreBreakdown: { quality: 92, taste: 90, health: 95, value: 88, popularity: 86 },
    isOrganic: false,
    popularity: 84,
    image: '/images/brown.jpg',
    description: 'Traditional Palakkadan Matta red parboiled rice with bold, nutrient-rich grains and an authentic earthy flavor.',
    stock: 140,
    characteristics: { length: 'Medium Bold', aroma: 'Earthy', texture: 'Hearty & Firm' },
    bestUses: ['Kerala Sadya', 'Fish Curry Meals', 'Kanji'],
  },
  {
    id: '14',
    name: 'IR64 Parboiled Rice',
    variety: 'IR64 Rice',
    category: 'IR64 Rice',
    price: RICE_PRICES_PER_KG['14'],
    rating: 4.3,
    reviewsCount: 275,
    smartScore: 83,
    scoreBreakdown: { quality: 82, taste: 83, health: 82, value: 97, popularity: 89 },
    isOrganic: false,
    popularity: 87,
    image: '/images/idli.jpg',
    description: 'Economical, high-yield IR64 parboiled long-grain rice ideal for everyday family meals, catering, and tiffin batter.',
    stock: 400,
    characteristics: { length: 'Long Grain', aroma: 'Neutral', texture: 'Separate & Non-sticky' },
    bestUses: ['Daily Meals', 'Catering', 'Fried Rice'],
  },
  {
    id: '15',
    name: 'Premium HMT Rice',
    variety: 'HMT Rice',
    category: 'HMT Rice',
    price: RICE_PRICES_PER_KG['15'],
    rating: 4.6,
    reviewsCount: 168,
    smartScore: 89,
    scoreBreakdown: { quality: 90, taste: 91, health: 84, value: 91, popularity: 85 },
    isOrganic: false,
    popularity: 85,
    image: '/images/sona.jpg',
    description: 'Fine, slender HMT Kolam rice loved for its light texture, quick cooking time, and versatility in everyday Indian cooking.',
    stock: 220,
    characteristics: { length: 'Short & Slender', aroma: 'Mildly Sweet', texture: 'Light & Fluffy' },
    bestUses: ['Daily Meals', 'Dal Chawal', 'Khichdi'],
  },
  ...RICE_CHIPPAM_PRODUCTS,
];

async function seedDefaults() {
  try {
    // 1. Ensure default admin user exists in MongoDB for JWT-authenticated admin actions
    const adminEmail = 'admin@smartrice.com';
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      await User.create({
        name: 'Admin User',
        email: adminEmail,
        phone: '9999999999',
        password: hashedPassword,
        address: 'SmartRice HQ',
        role: 'admin',
      });
      console.log('Seeded default admin user (admin@smartrice.com)');
    }

    // 2. Seed initial products if empty, or migrate old demo prices (< 15) & insert missing varieties
    const productCount = await Product.countDocuments();
    if (productCount === 0) {
      await Product.insertMany(INITIAL_PRODUCTS);
      console.log(`Seeded ${INITIAL_PRODUCTS.length} initial rice products to MongoDB`);
    } else {
      for (const prod of INITIAL_PRODUCTS) {
        const existing = await Product.findOne({ id: prod.id });
        if (!existing) {
          await Product.create(prod);
        } else if (existing.price < 15 || existing.name === '25 KG Rice Chippam' || existing.name === '75 KG Rice Chippam') {
          existing.name = prod.name;
          existing.variety = prod.variety;
          existing.category = prod.category;
          existing.unit = prod.unit || 'kg';
          existing.price = prod.price;
          existing.description = prod.description;
          existing.image = prod.image;
          await existing.save();
        }
      }
    }
    // 3. Drop stale legacy user_1 index on carts collection if present
    try {
      const cartIndexes = await Cart.collection.getIndexes();
      if (cartIndexes.user_1) {
        await Cart.collection.dropIndex('user_1');
        console.log('Dropped stale user_1 index from carts collection');
      }
    } catch {
      // Ignore if carts collection or index does not exist
    }
  } catch (error) {
    console.error('Seed defaults warning:', error.message);
  }
}

module.exports = seedDefaults;
