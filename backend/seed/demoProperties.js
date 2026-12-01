const path = require("path");
const dotenv = require("dotenv");
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const connectDB = require("../config/db");
const mongoose = require("mongoose");
const Property = require("../models/Property");
const User = require("../models/User");

const DEMO_OWNER_EMAIL = "demo-owner@realestate.test";
const DEMO_OWNER_PASSWORD = "DemoOwner123!";

const cities = [
  {
    city: "Noida",
    state: "Uttar Pradesh",
    pincode: "201301",
    rentBase: 18000,
    saleBase: 4500000,
    localities: ["Sector 62", "Sector 75", "Sector 137", "Sector 150", "Sector 50"],
  },
  {
    city: "Gurugram",
    state: "Haryana",
    pincode: "122001",
    rentBase: 24000,
    saleBase: 7500000,
    localities: ["DLF Phase 1", "Sector 56", "Sohna Road", "Golf Course Extension", "Sector 102"],
  },
  {
    city: "Delhi",
    state: "Delhi",
    pincode: "110075",
    rentBase: 22000,
    saleBase: 9000000,
    localities: ["Dwarka Sector 12", "Rohini Sector 9", "Vasant Kunj", "Saket", "Lajpat Nagar"],
  },
  {
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400053",
    rentBase: 32000,
    saleBase: 12000000,
    localities: ["Andheri West", "Powai", "Thane West", "Chembur", "Navi Mumbai"],
  },
  {
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560066",
    rentBase: 22000,
    saleBase: 8000000,
    localities: ["Whitefield", "Sarjapur Road", "HSR Layout", "Yelahanka", "Electronic City"],
  },
  {
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500032",
    rentBase: 18000,
    saleBase: 7000000,
    localities: ["Gachibowli", "Kondapur", "Miyapur", "Kukatpally", "Kokapet"],
  },
  {
    city: "Pune",
    state: "Maharashtra",
    pincode: "411057",
    rentBase: 18000,
    saleBase: 6500000,
    localities: ["Hinjawadi", "Wakad", "Baner", "Kharadi", "Hadapsar"],
  },
  {
    city: "Jaipur",
    state: "Rajasthan",
    pincode: "302021",
    rentBase: 14000,
    saleBase: 5500000,
    localities: ["Vaishali Nagar", "Mansarovar", "Jagatpura", "Malviya Nagar", "Ajmer Road"],
  },
  {
    city: "Lucknow",
    state: "Uttar Pradesh",
    pincode: "226010",
    rentBase: 13000,
    saleBase: 4500000,
    localities: ["Gomti Nagar", "Aliganj", "Indira Nagar", "Sushant Golf City", "Jankipuram"],
  },
  {
    city: "Agra",
    state: "Uttar Pradesh",
    pincode: "282001",
    rentBase: 11000,
    saleBase: 3500000,
    localities: ["Taj Nagari", "Dayalbagh", "Kamla Nagar", "Fatehabad Road", "Sikandra"],
  },
];

const propertyTypes = ["Flat", "Apartment", "House", "Villa", "Bungalow"];
const furnishings = ["Unfurnished", "Semi-Furnished", "Fully-Furnished"];
const propertyImages = [
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80",
];
const amenitySets = [
  ["Parking", "Security", "Power Backup"],
  ["Lift", "Parking", "Gym"],
  ["Garden", "Security", "Water Supply"],
  ["Lift", "Clubhouse", "Power Backup"],
  ["Parking", "Swimming Pool", "Security"],
];

const buildDemoProperties = (ownerId) =>
  cities.flatMap((location, cityIndex) =>
    location.localities.map((locality, localityIndex) => {
      const index = cityIndex * location.localities.length + localityIndex;
      const propertyType = propertyTypes[index % propertyTypes.length];
      const listingType = index % 2 === 0 ? "Rent" : "Sale";
      const bhk =
        propertyType === "Villa" || propertyType === "Bungalow"
          ? 3 + (localityIndex % 3)
          : 1 + (index % 4);
      const price =
        listingType === "Rent"
          ? location.rentBase + localityIndex * 3000
          : location.saleBase + localityIndex * 1500000;
      const title = `${bhk}BHK ${propertyType} in ${locality}, ${location.city}`;

      return {
        title,
        description: `A well-maintained ${bhk}BHK ${propertyType.toLowerCase()} in ${locality}, ${location.city}, with convenient access to local shops, schools, and transport.`,
        propertyType,
        listingType,
        price,
        rentalDetails:
          listingType === "Rent"
            ? {
                deposit: price * 2,
                leaseTermMonths: 11,
                maintenanceCharges: 1000 + (localityIndex % 4) * 500,
                furnishing: furnishings[index % furnishings.length],
              }
            : {},
        housingDetails: {
          bhk,
          bathrooms: Math.max(1, Math.ceil(bhk * 0.75)),
          areaSqft: 600 + (index % 10) * 150,
          floor: `${(index % 12) + 1}`,
          totalFloors: 15,
          amenities: amenitySets[index % amenitySets.length],
        },
        address: {
          street: locality,
          city: location.city,
          state: location.state,
          pincode: location.pincode,
        },
        images: [propertyImages[index % propertyImages.length]],
        owner: ownerId,
        status: "active",
      };
    })
  );

const seedDemoProperties = async () => {
  await connectDB();

  let owner = await User.findOne({ email: DEMO_OWNER_EMAIL });
  if (!owner) {
    owner = await User.create({
      name: "Demo Property Owner",
      email: DEMO_OWNER_EMAIL,
      password: DEMO_OWNER_PASSWORD,
      role: "owner",
    });
  } else if (owner.role !== "owner") {
    throw new Error(`${DEMO_OWNER_EMAIL} exists but is not an owner account.`);
  }

  const demoPropertyCount = Math.max(0, Number.parseInt(process.env.DEMO_PROPERTY_COUNT || "50", 10));
  const demoProperties = buildDemoProperties(owner._id).slice(0, demoPropertyCount);
  const possibleTitles = demoProperties.flatMap(({ title }, index) => [
    title,
    `Demo ${String(index + 1).padStart(2, "0")} - ${title}`,
  ]);
  const existingProperties = await Property.find({
    owner: owner._id,
    title: { $in: possibleTitles },
  });
  const existingByTitle = new Map(
    existingProperties.map((property) => [property.title, property])
  );
  const updates = [];
  const additions = [];

  demoProperties.forEach((demoProperty, index) => {
    const legacyTitle = `Demo ${String(index + 1).padStart(2, "0")} - ${demoProperty.title}`;
    const existing =
      existingByTitle.get(demoProperty.title) || existingByTitle.get(legacyTitle);

    if (!existing) {
      additions.push(demoProperty);
      return;
    }

    const update = { title: demoProperty.title };
    if (existing.images.length === 0) update.images = demoProperty.images;
    updates.push({
      updateOne: {
        filter: { _id: existing._id },
        update: { $set: update },
      },
    });
  });

  if (updates.length > 0) {
    await Property.bulkWrite(updates);
  }
  if (additions.length > 0) {
    await Property.insertMany(additions);
  }

  console.log(`Added ${additions.length} demo properties and updated ${updates.length}.`);
  console.log(`Demo owner login: ${DEMO_OWNER_EMAIL} / ${DEMO_OWNER_PASSWORD}`);
};

seedDemoProperties()
  .catch((error) => {
    console.error("Could not seed demo properties:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
