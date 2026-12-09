import { Fragment } from "react";
import Person from "@mui/icons-material/Person";

// GLOBAL CUSTOM COMPONENT
import ProfileForm from "components/profile-form/profile-form";

// LOCAL CUSTOM COMPONENT
import DashboardHeader from "../../dashboard-header";

// ===========================================================

export default function ProfileEditPageView({ user }) {
  return (
    <Fragment>
      {/* TITLE HEADER AREA */}
      <DashboardHeader
        Icon={Person}
        href="/profile"
        title="Edit Profile"
        buttonText="Back to Profile"
      />

      {/* SHARED PROFILE EDITOR (same component for every user type) */}
      <ProfileForm user={user} />
    </Fragment>
  );
}
