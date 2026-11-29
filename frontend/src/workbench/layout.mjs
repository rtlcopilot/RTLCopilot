export function resolveDockVisibility(preferences, width, activeDock = null) {
  let leftOpen = !preferences.leftCollapsed;
  let rightOpen = !preferences.rightCollapsed;
  if (width < 800) {
    leftOpen = activeDock === "left";
    rightOpen = activeDock === "right";
  } else if (width < 1400 && leftOpen && rightOpen) {
    if (activeDock === "left") rightOpen = false;
    else leftOpen = false;
  }
  return { leftCollapsed: !leftOpen, rightCollapsed: !rightOpen };
}
