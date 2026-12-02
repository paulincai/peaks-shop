import SimpleSchema from 'simpl-schema';

// Define the schema for the section-4 data
const Section4Schema = new SimpleSchema({
  'cards': Array,
  'cards.$': Object,
  'cards.$.type': {
    type: String,
    allowedValues: ['card', 'card-2', 'card-3']
  },
  'cards.$.title': String,
  'cards.$.body': {
    type: String,
    optional: true
  },
  'cards.$.imgUrl': String,
});

// Function to validate the section-4 data
export const validateSection4Data = (data) => {
  // Clean the data according to the schema
  const cleanData = Section4Schema.clean(data);

  // Validate the data against the schema
  Section4Schema.validate(cleanData);

  return cleanData;
};

export default Section4Schema;
