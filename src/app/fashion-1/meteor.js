import SimpleSchema from 'simpl-schema';

// Define the schema for the layout data object
const LayoutSchema = new SimpleSchema({
  // Footer schema
  'footer': Object,
  'footer.appStoreUrl': String,
  'footer.playStoreUrl': String,
  'footer.logo': String,
  'footer.contact': Array,
  'footer.contact.$': Object,
  'footer.contact.$.icon': String,
  'footer.contact.$.title': String,
  'footer.about': Array,
  'footer.about.$': Object,
  'footer.about.$.title': String,
  'footer.about.$.url': String,
  'footer.socials': Array,
  'footer.socials.$': Object,
  'footer.socials.$.icon': String,
  'footer.socials.$.url': String,
  'footer.description': String,
  'footer.customers': Array,
  'footer.customers.$': Object,
  'footer.customers.$.title': String,
  'footer.customers.$.url': String,

  // Mobile Navigation schema
  'mobileNavigation': Object,
  'mobileNavigation.version1': Array,
  'mobileNavigation.version1.$': Object,
  'mobileNavigation.version1.$.title': String,
  'mobileNavigation.version1.$.url': { type: String, optional: true },
  'mobileNavigation.version1.$.child': { type: Array, optional: true },
  'mobileNavigation.version1.$.child.$': Object,
  'mobileNavigation.version1.$.child.$.title': String,
  'mobileNavigation.version1.$.child.$.url': String,
  'mobileNavigation.version2': Array,
  'mobileNavigation.version2.$': Object,
  'mobileNavigation.version2.$.title': String,
  'mobileNavigation.version2.$.url': { type: String, optional: true },
  'mobileNavigation.version2.$.child': { type: Array, optional: true },
  'mobileNavigation.version2.$.child.$': Object,
  'mobileNavigation.version2.$.child.$.title': String,
  'mobileNavigation.version2.$.child.$.url': String,
  'mobileNavigation.logo': String,

  // Topbar schema
  'topbar': Object,
  'topbar.label': String,
  'topbar.title': String,
  'topbar.socials': Array,
  'topbar.socials.$': Object,
  'topbar.socials.$.icon': String,
  'topbar.socials.$.url': String,
  'topbar.languageOptions': Array,
  'topbar.languageOptions.$': Object,
  'topbar.languageOptions.$.title': String,
  'topbar.languageOptions.$.value': String,

  // Header schema
  'header': Object,
  'header.categories': Array,
  'header.categories.$': Object,
  'header.categories.$.icon': String,
  'header.categories.$.title': String,
  'header.categories.$.href': String,
  'header.categoryMenus': Array,
  'header.categoryMenus.$': Object,
  'header.categoryMenus.$.icon': String,
  'header.categoryMenus.$.title': String,
  'header.categoryMenus.$.href': { type: String, optional: true },
  'header.categoryMenus.$.child': { type: Array, optional: true },
  'header.categoryMenus.$.child.$': Object,
  'header.categoryMenus.$.child.$.title': String,
  'header.categoryMenus.$.child.$.href': String,
  'header.navigation': Array,
  'header.navigation.$': Object,
  'header.navigation.$.title': String,
  'header.navigation.$.url': { type: String, optional: true },
  'header.navigation.$.megaMenu': { type: Boolean, optional: true },
  'header.navigation.$.megaMenuWithSub': { type: Boolean, optional: true },
  'header.navigation.$.child': { type: Array, optional: true },
  'header.navigation.$.child.$': Object,
  'header.navigation.$.child.$.title': String,
  'header.navigation.$.child.$.url': { type: String, optional: true },
  'header.navigation.$.child.$.child': { type: Array, optional: true },
  'header.navigation.$.child.$.child.$': Object,
  'header.navigation.$.child.$.child.$.title': String,
  'header.navigation.$.child.$.child.$.url': String,
  'header.logo': String,
});

// Function to validate the layout data
export const validateLayoutData = (data) => {
  // Clean the data according to the schema
  const cleanData = LayoutSchema.clean(data);

  // Validate the data against the schema
  LayoutSchema.validate(cleanData);

  return cleanData;
};

export default LayoutSchema;
