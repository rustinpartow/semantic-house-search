/**
 * SearchForm Component - Handles search form interactions and validation
 */
import { validateSearchForm, hasValidationErrors, debounce, sanitizeInput } from '../utils/validators.js';

class SearchForm {
  constructor(apiService, eventBus) {
    this.apiService = apiService;
    this.eventBus = eventBus;

    // Form elements
    this.form = document.getElementById('searchForm');
    this.queryInput = document.getElementById('query');
    this.submitBtn = document.getElementById('searchBtn');

    // Form controls
    this.minPriceInput = document.getElementById('min_price');
    this.maxPriceInput = document.getElementById('max_price');
    this.minSqftInput = document.getElementById('min_sqft');
    this.maxSqftInput = document.getElementById('max_sqft');
    this.radiusSlider = document.getElementById('radius');
    this.centerInput = document.getElementById('center');

    // Display elements
    this.minPriceDisplay = document.getElementById('min_price_display');
    this.maxPriceDisplay = document.getElementById('max_price_display');
    this.minSqftDisplay = document.getElementById('min_sqft_display');
    this.maxSqftDisplay = document.getElementById('max_sqft_display');
    this.radiusDisplay = document.getElementById('radius_display');

    // State
    this.isSubmitting = false;
    this.validationErrors = {};

    this.init();
  }

  init() {
    if (!this.form) {
      console.error('Search form not found');
      return;
    }

    this.setupEventListeners();
    this.setupSliders();
    this.setupExampleQueries();
    this.updateDisplayValues();
  }

  setupEventListeners() {
    // Form submission
    this.form.addEventListener('submit', (e) => this.handleSubmit(e));

    // Input validation with debouncing
    const debouncedValidation = debounce(() => this.validateForm(), 300);

    this.queryInput?.addEventListener('input', debouncedValidation);
    this.centerInput?.addEventListener('input', debouncedValidation);

    // Input updates
    [this.minPriceInput, this.maxPriceInput, this.minSqftInput,
     this.maxSqftInput, this.radiusSlider].forEach(input => {
      if (input) {
        input.addEventListener('input', () => {
          this.updateDisplayValues();
          this.validateForm();
          if (input === this.radiusSlider) {
            this.emitRadiusChange();
          }
        });
      }
    });

    // Enter key support for query input
    this.queryInput?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.handleSubmit(e);
      }
    });
  }

  setupSliders() {
    // Initialize input values if not set
    if (this.minPriceInput && !this.minPriceInput.value) {
      this.minPriceInput.value = '1000000';
    }
    if (this.maxPriceInput && !this.maxPriceInput.value) {
      this.maxPriceInput.value = '2000000';
    }
    if (this.minSqftInput && !this.minSqftInput.value) {
      this.minSqftInput.value = '1000';
    }
    if (this.maxSqftInput && !this.maxSqftInput.value) {
      this.maxSqftInput.value = '2000';
    }
    if (this.radiusSlider && !this.radiusSlider.value) {
      this.radiusSlider.value = '2.0';
    }
  }

  setupExampleQueries() {
    const exampleButtons = document.querySelectorAll('.example-query');
    exampleButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        const query = button.dataset.query;
        if (query && this.queryInput) {
          this.queryInput.value = query;
          this.queryInput.focus();
          this.validateForm();
        }
      });
    });
  }

  updateDisplayValues() {
    if (this.minPriceDisplay && this.minPriceInput) {
      this.minPriceDisplay.textContent = this.formatCurrency(this.minPriceInput.value);
    }
    if (this.maxPriceDisplay && this.maxPriceInput) {
      this.maxPriceDisplay.textContent = this.formatCurrency(this.maxPriceInput.value);
    }
    if (this.minSqftDisplay && this.minSqftInput) {
      this.minSqftDisplay.textContent = this.formatNumber(this.minSqftInput.value) + ' sqft';
    }
    if (this.maxSqftDisplay && this.maxSqftInput) {
      this.maxSqftDisplay.textContent = this.formatNumber(this.maxSqftInput.value) + ' sqft';
    }
    if (this.radiusDisplay && this.radiusSlider) {
      this.radiusDisplay.textContent = `${this.radiusSlider.value} miles`;
    }
  }

  emitRadiusChange() {
    if (this.radiusSlider && this.centerInput) {
      this.eventBus.emit('radius:change', {
        center: this.centerInput.value || 'San Francisco, CA',
        radius: parseFloat(this.radiusSlider.value) || 2.0,
      });
    }
  }

  async handleSubmit(e) {
    e.preventDefault();

    if (this.isSubmitting) {
      return;
    }

    const formData = this.getFormData();
    const errors = validateSearchForm(formData);

    if (hasValidationErrors(errors)) {
      this.displayValidationErrors(errors);
      return;
    }

    this.clearValidationErrors();
    this.setSubmitting(true);

    try {
      this.eventBus.emit('search:start', formData);

      const searchParams = this.prepareSearchParams(formData);
      const results = await this.apiService.searchProperties(searchParams);

      this.eventBus.emit('search:success', results);
    } catch (error) {
      console.error('Search failed:', error);
      this.eventBus.emit('search:error', error);
    } finally {
      this.setSubmitting(false);
    }
  }

  getFormData() {
    return {
      query: sanitizeInput(this.queryInput?.value || ''),
      min_price: this.minPriceInput?.value || '1000000',
      max_price: this.maxPriceInput?.value || '2000000',
      min_sqft: this.minSqftInput?.value || '1000',
      max_sqft: this.maxSqftInput?.value || '2000',
      radius: this.radiusSlider?.value || '2.0',
      center: sanitizeInput(this.centerInput?.value || 'San Francisco, CA'),
    };
  }

  prepareSearchParams(formData) {
    return {
      query: formData.query,
      min_price: parseInt(formData.min_price),
      max_price: parseInt(formData.max_price),
      min_sqft: parseInt(formData.min_sqft),
      max_sqft: parseInt(formData.max_sqft),
      radius: parseFloat(formData.radius),
      center: formData.center,
      home_types: ['house', 'condo', 'townhouse'],
      include_sold: false,
      enable_semantic: true,
      semantic_weight: 0.3,
    };
  }

  validateForm() {
    const formData = this.getFormData();
    this.validationErrors = validateSearchForm(formData);

    if (hasValidationErrors(this.validationErrors)) {
      this.displayValidationErrors(this.validationErrors);
      this.setFormValid(false);
    } else {
      this.clearValidationErrors();
      this.setFormValid(true);
    }
  }

  displayValidationErrors(errors) {
    this.clearValidationErrors();

    Object.keys(errors).forEach(field => {
      const errorMessages = errors[field];
      const fieldElement = this.getFieldElement(field);

      if (fieldElement) {
        fieldElement.classList.add('error');

        // Create error message element
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = errorMessages[0]; // Show first error

        fieldElement.parentNode.appendChild(errorDiv);
      }
    });
  }

  clearValidationErrors() {
    // Remove error classes
    this.form.querySelectorAll('.error').forEach(element => {
      element.classList.remove('error');
    });

    // Remove error messages
    this.form.querySelectorAll('.error-message').forEach(element => {
      element.remove();
    });
  }

  getFieldElement(field) {
    const fieldMap = {
      query: this.queryInput,
      price: this.minPriceInput,
      sqft: this.minSqftInput,
      radius: this.radiusSlider,
      center: this.centerInput,
    };

    return fieldMap[field];
  }

  setFormValid(isValid) {
    if (this.submitBtn) {
      this.submitBtn.disabled = !isValid || this.isSubmitting;
    }
  }

  setSubmitting(isSubmitting) {
    this.isSubmitting = isSubmitting;

    if (this.submitBtn) {
      this.submitBtn.disabled = isSubmitting;
      this.submitBtn.textContent = isSubmitting ? 'Searching...' : 'Search Properties';
    }

    // Disable form inputs during submission
    const inputs = this.form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
      input.disabled = isSubmitting;
    });
  }

  // Utility methods
  formatCurrency(amount) {
    return parseInt(amount).toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  }

  formatNumber(number) {
    return parseInt(number).toLocaleString('en-US');
  }

  // Public methods
  reset() {
    if (this.form) {
      this.form.reset();
      this.setupSliders();
      this.updateDisplayValues();
      this.clearValidationErrors();
      this.setFormValid(true);
    }
  }

  setQuery(query) {
    if (this.queryInput) {
      this.queryInput.value = query;
      this.validateForm();
    }
  }

  focus() {
    if (this.queryInput) {
      this.queryInput.focus();
    }
  }
}

export default SearchForm;