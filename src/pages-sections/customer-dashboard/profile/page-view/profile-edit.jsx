import { Fragment } from "react";
import Card from "@mui/material/Card";
import Person from "@mui/icons-material/Person";

// GLOBAL CUSTOM COMPONENTS
import ProfileCover from "components/profile-cover/profile-cover";

// LOCAL CUSTOM COMPONENT
import ProfileEditForm from "../edit-form";
import DashboardHeader from "../../dashboard-header";

// CUSTOM DATA MODEL


// ===========================================================


// ===========================================================

export default function ProfileEditPageView({
  user
}) {
  return <Fragment>
      {/* TITLE HEADER AREA */}
      <DashboardHeader Icon={Person} href="/profile" title="Edit Profile" buttonText="Back to Profile" />

      <Card sx={{
      p: 3
    }}>
        {/* USER AVATAR + COVER */}
        <ProfileCover name={user.name} avatar={user.avatar} cover={user.cover} />

        {/* PROFILE EDITOR FORM */}
        <ProfileEditForm user={user} />
      </Card>
    </Fragment>;
}