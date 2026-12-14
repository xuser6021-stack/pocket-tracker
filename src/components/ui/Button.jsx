import { forwardRef } from "react";
import "./ui.css";

export const Button = forwardRef(function Button({ variant = "primary", size = "md", className = "", ...props }, ref) {
  return <button ref={ref} className={`pt-btn pt-btn--${variant} pt-btn--${size} ${className}`} {...props} />;
});
