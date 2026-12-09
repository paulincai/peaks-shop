// GLOBAL CUSTOM COMPONENT
import ProfileForm from "components/profile-form/profile-form";

// LOCAL CUSTOM COMPONENT
import PageWrapper from "../../page-wrapper";

// ==============================================================

// Account settings reuse the shared profile editor so vendors, customers and
// platform admins all update the same `users` document with one component.

export default function AccountSettingsPageView({ user }) {
  return (
    <PageWrapper title="Account Setting">
      <ProfileForm user={user} />
    </PageWrapper>
  );
}
