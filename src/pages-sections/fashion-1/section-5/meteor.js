import SimpleSchema from 'simpl-schema';

// Define the schema for the hot deals data
const HotDealsSchema = new SimpleSchema({
  'hotDeals': Array,
  'hotDeals.$': Object,
  'hotDeals.$.offerName': String,
  'hotDeals.$.offerTagline': String,
  'hotDeals.$.expireDate': String,
  'hotDeals.$.productName': String,
  'hotDeals.$.imgUrl': String,
  'hotDeals.$.offerDescription': String,
});

// Function to validate the hot deals data
export const validateHotDealsData = (data) => {
  // Clean the data according to the schema
  const cleanData = HotDealsSchema.clean(data);

  // Validate the data against the schema
  HotDealsSchema.validate(cleanData);

  return cleanData;
};

export default HotDealsSchema;
