import SimpleSchema from 'simpl-schema';

// Define the schema for the section-1 data
const Section1Schema = new SimpleSchema({
  'cards': Array,
  'cards.$': Object,
  'cards.$.badge': String,
  'cards.$.body': String,
  'cards.$.title': String,
  'cards.$.imgUrl': String,
});

// Function to validate the section-1 data
export const validateSection1Data = (data) => {
  // Clean the data according to the schema
  const cleanData = Section1Schema.clean(data);

  // Validate the data against the schema
  Section1Schema.validate(cleanData);

  return cleanData;
};

export default Section1Schema;
