import { LeadInput } from "@/types/lead";

export interface ValidationErrors {
  full_name?: string;
  email?: string;
  service_required?: string;
  budget?: string;
  phone?: string;
}

export function validateLead(data: Partial<LeadInput>): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!data.full_name || data.full_name.trim().length < 2) {
    errors.full_name = "Full name must be at least 2 characters.";
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!data.email || !emailRegex.test(data.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!data.service_required || data.service_required.trim().length === 0) {
    errors.service_required = "Service required is a mandatory selection.";
  }

  if (data.budget !== undefined && data.budget !== null) {
    const budgetVal = Number(data.budget);
    if (isNaN(budgetVal) || budgetVal < 0) {
      errors.budget = "Budget must be a non-negative number.";
    }
  }

  if (data.phone && data.phone.trim().length > 0) {
    // Basic phone validation (allowing digits, spaces, hyphens, and parentheses)
    const phoneRegex = /^[+]*[(]{0,1}[0-9]{1,4}[)]{0,1}[-\s\./0-9]*$/;
    if (!phoneRegex.test(data.phone)) {
      errors.phone = "Please enter a valid phone number format.";
    }
  }

  return errors;
}
