import SimpleSchema from 'simpl-schema';

// Define the schema for the service list data
const ServiceListSchema = new SimpleSchema({
  'services': Array,
  'services.$': Object,
  'services.$.id': String,
  'services.$.icon': String,
  'services.$.title': String,
  'services.$.description': String,
});

// Function to validate the service list data
export const validateServiceListData = (data) => {
  // Clean the data according to the schema
  const cleanData = ServiceListSchema.clean(data);

  // Validate the data against the schema
  ServiceListSchema.validate(cleanData);

  return cleanData;
};

export default ServiceListSchema;
