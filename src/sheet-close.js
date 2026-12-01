import React from "react";
import { Button } from "./ui";

export function SheetClose({ disabled, onPress }) {
  return <Button quiet disabled={disabled} onPress={onPress}>Cancel</Button>;
}
