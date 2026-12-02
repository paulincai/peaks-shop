import SimpleSchema from 'simpl-schema';

// Define the schema for the trending items products
const TrendingItemsSchema = new SimpleSchema({
  'products': Array,
  'products.$': Object,
  'products.$.id': String,
  'products.$.slug': String,
  'products.$.shop': Object,
  'products.$.shop.id': String,
  'products.$.shop.slug': String,
  'products.$.shop.user': Object,
  'products.$.shop.user.id': String,
  'products.$.shop.user.email': String,
  'products.$.shop.user.phone': String,
  'products.$.shop.user.avatar': String,
  'products.$.shop.user.password': String,
  'products.$.shop.user.dateOfBirth': String,
  'products.$.shop.user.verified': Boolean,
  'products.$.shop.user.name': Object,
  'products.$.shop.user.name.firstName': String,
  'products.$.shop.user.name.lastName': String,
  'products.$.shop.email': String,
  'products.$.shop.name': String,
  'products.$.shop.phone': String,
  'products.$.shop.address': String,
  'products.$.shop.verified': Boolean,
  'products.$.shop.coverPicture': String,
  'products.$.shop.profilePicture': String,
  'products.$.shop.socialLinks': Object,
  'products.$.shop.socialLinks.facebook': { type: String, optional: true },
  'products.$.shop.socialLinks.youtube': { type: String, optional: true },
  'products.$.shop.socialLinks.twitter': { type: String, optional: true },
  'products.$.shop.socialLinks.instagram': { type: String, optional: true },
  'products.$.title': String,
  'products.$.brand': { type: String, optional: true },
  'products.$.price': Number,
  'products.$.size': { type: String, optional: true },
  'products.$.colors': Array,
  'products.$.colors.$': { type: String, optional: true },
  'products.$.discount': Number,
  'products.$.thumbnail': String,
  'products.$.images': Array,
  'products.$.images.$': String,
  'products.$.categories': Array,
  'products.$.categories.$': { type: String, optional: true },
  'products.$.status': { type: String, optional: true },
  'products.$.reviews': Array,
  'products.$.reviews.$': { type: Object, optional: true },
  'products.$.rating': Number,
  'products.$.for': Object,
  'products.$.for.demo': String,
  'products.$.for.type': String,
});

// Function to validate the trending items data
export const validateTrendingItemsData = (data) => {
  // Clean the data according to the schema
  const cleanData = TrendingItemsSchema.clean(data);

  // Validate the data against the schema
  TrendingItemsSchema.validate(cleanData);

  return cleanData;
};

export default TrendingItemsSchema;
