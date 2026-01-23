import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, RegisterRequest } from '../../services/auth.service';
import { ThemeService } from '../../services/theme.service';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {
  registrationForm: FormGroup;
  
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  isDarkTheme$: Observable<boolean>;

  // Password validation state
  passwordValidation = {
    length: false,
    number: false,
    special: false,
    letters: false,
    capital: false,
    isValid: false
  };

  // Gender dropdown state
  showGenderDropdown = false;
  selectedGenderName = '';

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private themeService: ThemeService,
    private router: Router
  ) {
    this.registrationForm = this.formBuilder.group({
      first_name: ['', [Validators.required, Validators.minLength(2)]],
      last_name: ['', [Validators.required, Validators.minLength(2)]],
      username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, this.passwordValidator.bind(this)]],
      confirmPassword: ['', [Validators.required]],
      date_of_birth: ['', [Validators.required]],
      phone_number: [''],
      department: [''],
      position: [''],
      gender: ['']
    }, { validators: this.passwordMatchValidator });
    
    this.isDarkTheme$ = this.themeService.currentTheme$.pipe(
      map(theme => theme === 'dark')
    );

    // Watch password changes for real-time validation
    this.registrationForm.get('password')?.valueChanges.subscribe(password => {
      this.validatePasswordRealTime(password);
    });
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  validatePasswordRealTime(password: string) {
    if (!password) {
      this.passwordValidation = {
        length: false,
        number: false,
        special: false,
        letters: false,
        capital: false,
        isValid: false
      };
      return;
    }

    // Check length (at least 8 characters)
    this.passwordValidation.length = password.length >= 8;

    // Check number (at least 1)
    this.passwordValidation.number = /\d/.test(password);

    // Check special character (at least 1)
    this.passwordValidation.special = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

    // Check letters (at least 3)
    const letterCount = (password.match(/[a-zA-Z]/g) || []).length;
    this.passwordValidation.letters = letterCount >= 3;

    // Check capital letter (at least 1)
    this.passwordValidation.capital = /[A-Z]/.test(password);

    // Overall validation
    this.passwordValidation.isValid = 
      this.passwordValidation.length &&
      this.passwordValidation.number &&
      this.passwordValidation.special &&
      this.passwordValidation.letters &&
      this.passwordValidation.capital;
  }

  passwordValidator(control: any) {
    const password = control.value;
    if (!password) return null;

    const errors: any = {};
    
    // At least 8 characters
    if (password.length < 8) {
      errors.minLength = { requiredLength: 8, actualLength: password.length };
    }
    
    // At least 1 number
    if (!/\d/.test(password)) {
      errors.noNumber = true;
    }
    
    // At least 1 special character
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.noSpecialChar = true;
    }
    
    // At least 3 letters
    const letterCount = (password.match(/[a-zA-Z]/g) || []).length;
    if (letterCount < 3) {
      errors.insufficientLetters = { required: 3, actual: letterCount };
    }
    
    // At least 1 capital letter
    if (!/[A-Z]/.test(password)) {
      errors.noCapitalLetter = true;
    }
    
    return Object.keys(errors).length > 0 ? errors : null;
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');
    
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    
    return null;
  }

  onSubmit(): void {
    if (this.registrationForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';

      const registrationData = this.registrationForm.value;
      // Remove confirmPassword from the data sent to backend
      delete registrationData.confirmPassword;

      this.authService.register(registrationData).subscribe({
        next: (response) => {
          this.isLoading = false;
          if (response.success) {
            // Registration successful, user is automatically logged in
            // Redirect to dashboard
            this.router.navigate(['/dashboard']);
          } else {
            this.errorMessage = response.message;
          }
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.error?.message || 'Registration failed. Please try again.';
        }
      });
    } else {
      this.markFormGroupTouched(this.registrationForm);
    }
  }

  private markFormGroupTouched(form: FormGroup): void {
    Object.keys(form.controls).forEach(key => {
      const control = form.get(key);
      control?.markAsTouched();
    });
  }


  private formatFieldName(fieldKey: string): string {
    const fieldNameMap: { [key: string]: string } = {
      'first_name': 'First Name',
      'last_name': 'Last Name',
      'date_of_birth': 'Date of Birth',
      'phone_number': 'Phone Number',
      'confirmPassword': 'Confirm Password'
    };
    
    return fieldNameMap[fieldKey] || fieldKey.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  getFormErrors(): string[] {
    const errors: string[] = [];
    
    // Check each field for errors
    Object.keys(this.registrationForm.controls).forEach(key => {
      const field = this.registrationForm.get(key);
      if (field?.errors && field.touched) {
        if (field.errors['required']) {
          const fieldName = this.formatFieldName(key);
          errors.push(`${fieldName} is required`);
        }
        if (field.errors['email']) {
          errors.push('Please enter a valid email address');
        }
        if (field.errors['minlength']) {
          const minLength = field.errors['minlength'].requiredLength;
          const fieldName = this.formatFieldName(key);
          errors.push(`${fieldName} must be at least ${minLength} characters long`);
        }
        if (field.errors['maxlength']) {
          const maxLength = field.errors['maxlength'].requiredLength;
          const fieldName = this.formatFieldName(key);
          errors.push(`${fieldName} cannot be more than ${maxLength} characters long`);
        }
        if (field.errors['passwordMismatch']) {
          errors.push('Passwords do not match');
        }
        if (field.errors['noNumber']) {
          errors.push('Password must contain at least 1 number');
        }
        if (field.errors['noSpecialChar']) {
          errors.push('Password must contain at least 1 special character');
        }
        if (field.errors['insufficientLetters']) {
          errors.push('Password must contain at least 3 letters');
        }
        if (field.errors['noCapitalLetter']) {
          errors.push('Password must contain at least 1 capital letter');
        }
      }
    });
    
    return errors;
  }

  getFieldError(fieldName: string): string {
    const field = this.registrationForm.get(fieldName);
    if (field?.errors && field.touched) {
      const formattedFieldName = this.formatFieldName(fieldName);
      if (field.errors['required']) {
        return `${formattedFieldName} is required`;
      }
      if (field.errors['email']) {
        return 'Please enter a valid email address';
      }
      if (field.errors['minlength']) {
        const minLength = field.errors['minlength'].requiredLength;
        return `${formattedFieldName} must be at least ${minLength} characters long`;
      }
      if (field.errors['maxlength']) {
        const maxLength = field.errors['maxlength'].requiredLength;
        return `${formattedFieldName} cannot be more than ${maxLength} characters long`;
      }
      if (field.errors['passwordMismatch']) {
        return 'Passwords do not match';
      }
      if (field.errors['noNumber']) {
        return 'Password must contain at least 1 number';
      }
      if (field.errors['noSpecialChar']) {
        return 'Password must contain at least 1 special character';
      }
      if (field.errors['insufficientLetters']) {
        return 'Password must contain at least 3 letters';
      }
      if (field.errors['noCapitalLetter']) {
        return 'Password must contain at least 1 capital letter';
      }
    }
    return '';
  }

  // Gender dropdown methods
  toggleGenderDropdown(): void {
    this.showGenderDropdown = !this.showGenderDropdown;
  }

  onGenderDropdownBlur(): void {
    // Delay hiding to allow click events to register
    setTimeout(() => {
      this.showGenderDropdown = false;
    }, 150);
  }

  selectGender(value: string, displayName: string): void {
    this.registrationForm.patchValue({ gender: value });
    this.selectedGenderName = displayName;
    this.showGenderDropdown = false;
  }
}