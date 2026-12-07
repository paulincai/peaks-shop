import { Fragment } from "react";
import Typography from "@mui/material/Typography";

// CUSTOM COMPONENTS
import NavItem from "./nav-item";

// STYLED COMPONENTS
import { MainContainer } from "./styles";

// API FUNCTIONS
import { getNavigation } from "utils/__api__/user-dashboard";
export default async function Navigation({
  embedded = false
}) {
  const navigation = await getNavigation();
  if (!navigation) return null;

  // The embedded shop only exposes shopper pages, so drop the selling /
  // shop-onboarding group (and any other group left empty after filtering).
  const groups = (embedded ? navigation.map(item => ({
    ...item,
    list: item.list.filter(listItem => listItem.href !== "/shops/create")
  })) : navigation).filter(item => item.list.length > 0);
  return <MainContainer>
      {groups.map(item => <Fragment key={item.title}>
          <Typography variant="body1" sx={{
        fontSize: 12,
        color: "grey.600",
        padding: "26px 30px 1rem",
        textTransform: "uppercase"
      }}>
            {item.title}
          </Typography>

          {item.list.map(listItem => <NavItem item={listItem} key={listItem.title} />)}
        </Fragment>)}
    </MainContainer>;
}