import SimpleSchema from 'simpl-schema';

// Define the schema for the product object
const ProductSchema = new SimpleSchema({
  'id': String,
  'slug': String,
  'shop': Object,
  'shop.id': String,
  'shop.slug': String,
  'shop.user': Object,
  'shop.user.id': String,
  'shop.user.email': String,
  'shop.user.phone': String,
  'shop.user.avatar': String,
  'shop.user.password': String,
  'shop.user.dateOfBirth': String,
  'shop.user.verified': Boolean,
  'shop.user.name': Object,
  'shop.user.name.firstName': String,
  'shop.user.name.lastName': String,
  'shop.email': String,
  'shop.name': String,
  'shop.phone': String,
  'shop.address': String,
  'shop.verified': Boolean,
  'shop.coverPicture': String,
  'shop.profilePicture': String,
  'shop.socialLinks': Object,
  'shop.socialLinks.facebook': { type: String, optional: true },
  'shop.socialLinks.youtube': { type: String, optional: true },
  'shop.socialLinks.twitter': { type: String, optional: true },
  'shop.socialLinks.instagram': { type: String, optional: true },
  'title': String,
  'brand': { type: String, optional: true },
  'price': Number,
  'size': { type: String, optional: true },
  'colors': { type: Array, optional: true },
  'colors.$': { type: String, optional: true },
  'discount': Number,
  'thumbnail': String,
  'images': Array,
  'images.$': String,
  'categories': Array,
  'categories.$': String,
  'status': { type: String, optional: true },
  'reviews': Array,
  'reviews.$': { type: Object, optional: true },
  'rating': Number,
  'for': Object,
  'for.demo': String,
  'for.type': String,
});

// Define the schema for the article object
const ArticleSchema = new SimpleSchema({
  'id': String,
  'title': String,
  'description': String,
  'thumbnail': String,
  'shop': Object,
  'shop.id': String,
  'shop.slug': String,
  'shop.user': Object,
  'shop.user.id': String,
  'shop.user.email': String,
  'shop.user.phone': String,
  'shop.user.avatar': String,
  'shop.user.password': String,
  'shop.user.dateOfBirth': String,
  'shop.user.verified': Boolean,
  'shop.user.name': Object,
  'shop.user.name.firstName': String,
  'shop.user.name.lastName': String,
  'shop.email': String,
  'shop.name': String,
  'shop.phone': String,
  'shop.address': String,
  'shop.verified': Boolean,
  'shop.coverPicture': String,
  'shop.profilePicture': String,
  'shop.socialLinks': Object,
  'shop.socialLinks.facebook': { type: String, optional: true },
  'shop.socialLinks.youtube': { type: String, optional: true },
  'shop.socialLinks.twitter': { type: String, optional: true },
  'shop.socialLinks.instagram': { type: String, optional: true },
  'user': Object,
  'user.id': String,
  'user.email': String,
  'user.phone': String,
  'user.avatar': String,
  'user.password': String,
  'user.dateOfBirth': String,
  'user.verified': Boolean,
  'user.name': Object,
  'user.name.firstName': String,
  'user.name.lastName': String,
  'createdAt': String,
  'slug': String,
});

// Define the schema for the category object
const CategorySchema = new SimpleSchema({
  'id': String,
  'name': String,
  'icon': { type: String, optional: true },
  'image': String,
  'slug': String,
  'parent': Array,
  'parent.$': { type: String, optional: true },
  'description': { type: String, optional: true },
  'for': Object,
  'for.demo': String,
  'for.type': String,
});

// Define the schema for the service object
const ServiceSchema = new SimpleSchema({
  'id': String,
  'icon': String,
  'title': String,
  'description': String,
});

// Define the schema for the brand object
const BrandSchema = new SimpleSchema({
  'id': String,
  'slug': String,
  'name': String,
  'image': String,
  'type': String,
});

// Define the schema for the main carousel data object
const MainCarouselSchema = new SimpleSchema({
  'title': String,
  'imgUrl': String,
  'description': String,
  'buttonText': String,
  'buttonLik': String,
});

// Function to validate the product data
export const validateProductData = (data) => {
  // Clean the data according to the schema
  const cleanData = ProductSchema.clean(data);

  // Validate the data against the schema
  ProductSchema.validate(cleanData);

  return cleanData;
};

// Function to validate the article data
export const validateArticleData = (data) => {
  // Clean the data according to the schema
  const cleanData = ArticleSchema.clean(data);

  // Validate the data against the schema
  ArticleSchema.validate(cleanData);

  return cleanData;
};

// Function to validate the category data
export const validateCategoryData = (data) => {
  // Clean the data according to the schema
  const cleanData = CategorySchema.clean(data);

  // Validate the data against the schema
  CategorySchema.validate(cleanData);

  return cleanData;
};

// Function to validate the service data
export const validateServiceData = (data) => {
  // Clean the data according to the schema
  const cleanData = ServiceSchema.clean(data);

  // Validate the data against the schema
  ServiceSchema.validate(cleanData);

  return cleanData;
};

// Function to validate the brand data
export const validateBrandData = (data) => {
  // Clean the data according to the schema
  const cleanData = BrandSchema.clean(data);

  // Validate the data against the schema
  BrandSchema.validate(cleanData);

  return cleanData;
};

// Function to validate the main carousel data
export const validateMainCarouselData = (data) => {
  // Clean the data according to the schema
  const cleanData = MainCarouselSchema.clean(data);

  // Validate the data against the schema
  MainCarouselSchema.validate(cleanData);

  return cleanData;
};

// Export all schemas
export {
  ProductSchema,
  ArticleSchema,
  CategorySchema,
  ServiceSchema,
  BrandSchema,
  MainCarouselSchema,
};
