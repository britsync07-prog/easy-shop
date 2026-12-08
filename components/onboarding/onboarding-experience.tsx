"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Layers2,
  ArrowRight,
  ArrowLeft,
  Check,
  ShieldCheck,
  Store,
  Package,
  RefreshCw,
} from "lucide-react";
import { onboardingService as service } from "@/services/commerce";
import { ApiError } from "@/lib/api/client";
import { rememberShop, rememberedShop, formatMoney } from "@/adapters/commerce";
import {
  storefrontDisplayUrl,
  storefrontUrl,
  suggestStorefrontSubdomain,
} from "@/lib/storefront-url";
import type {
  OnboardingState,
  StoreTemplate,
  Language,
} from "@/types/commerce";
import {
  COUNTRIES,
  CURRENCIES,
  SUPPORTED_LANGUAGES,
  findCountry,
  type CountryData,
} from "@/config/countries";
import {
  humanizeProductError,
  validateOnboardingFirstProduct,
} from "@/lib/validation/product-errors";

const steps = [
  "Store",
  "Selling details",
  "First product",
  "Preview & publish",
];

const initial = {
  shopName: "",
  subdomain: "",
  category: "fashion",
  country: "BD",
  currency: "BDT",
  language: "bn" as Language,
  displayName: "",
  address: "",
  supportEmail: "",
  supportPhone: "",
  deliveryCharge: "0",
  deliveryArea: "",
  deliveryEstimate: "",
  returnDays: "3",
  returnPolicy: "",
  codAllowed: "true",
  productName: "",
  productImageUrl: "",
  productDescription: "",
  price: "",
  stock: "",
  templateId: "",
};

export default function OnboardingExperience({
  enabled,
}: {
  enabled: boolean;
}) {
  const [state, setState] = useState<OnboardingState | null>(null);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(initial);
  // Kept for backwards-compatible saved setup data; template selection has moved out of the launch path.
  const [templates] = useState<StoreTemplate[]>([]);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [notice, setNotice] = useState("");
  const [resume, setResume] = useState("");
  const [checked, setChecked] = useState(false);
  const [subdomainManuallyEdited, setSubdomainManuallyEdited] = useState(false);
  const [launchConsent, setLaunchConsent] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  // Country, Currency & Language defaults management
  const [userModifiedCurrency, setUserModifiedCurrency] = useState(false);
  const [userModifiedLanguage, setUserModifiedLanguage] = useState(false);
  const [pendingCountryChange, setPendingCountryChange] =
    useState<CountryData | null>(null);

  // Step 2 product validation
  const [productErrors, setProductErrors] = useState<Record<string, string>>(
    {},
  );

  const selectedCountry = findCountry(values.country) ?? COUNTRIES[0];

  function accept(next: OnboardingState) {
    setState(next);
    rememberShop(next.shop.id, next.shop.displayName);
    setResume(next.shop.id);
    window.history.replaceState(
      null,
      "",
      `/onboarding?shop=${encodeURIComponent(next.shop.id)}`,
    );

    const savedCountry =
      findCountry(next.shop.country)?.code ??
      next.shop.country ??
      initial.country;
    setValues((v) => ({
      ...v,
      country: savedCountry,
      currency: next.shop.currency ?? v.currency,
      language: next.shop.language ?? v.language,
      displayName: next.shop.displayName,
      subdomain: next.shop.subdomain,
      address: next.shop.address ?? "",
      deliveryCharge: String(next.shop.policyDefaults.deliveryCharge),
      returnDays: String(next.shop.policyDefaults.returnDays),
      codAllowed: String(next.shop.policyDefaults.codAllowed),
      supportEmail: next.shop.supportEmail ?? "",
      supportPhone: next.shop.supportPhone ?? "",
      deliveryArea: next.shop.policyDefaults.deliveryArea ?? "",
      deliveryEstimate: next.shop.policyDefaults.deliveryEstimate ?? "",
      returnPolicy: next.shop.policyDefaults.returnPolicy ?? "",
    }));
    setSubdomainManuallyEdited(true);
  }

  async function retrieve(id: string) {
    if (!/^[a-f0-9-]{36}$/i.test(id)) {
      setError(
        new ApiError(
          400,
          "VALIDATION_ERROR",
          "Enter the saved shop ID from your setup URL.",
        ),
      );
      return;
    }
    setPending(true);
    setError(null);
    try {
      const next = await service.get(id);
      accept(next);
      setStep(
        next.shop.status === "launched"
          ? 3
          : next.shop.onboardingStep === "shop"
            ? 1
            : next.shop.onboardingStep === "products"
              ? 2
              : 3,
      );
      setNotice("Saved shop loaded.");
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let active = true;
    const controller = new AbortController();
    const id =
      new URLSearchParams(window.location.search).get("shop") ??
      rememberedShop();
    const metaOutcome = new URLSearchParams(window.location.search).get("meta");
    if (!id) {
      return () => {
        active = false;
        controller.abort();
      };
    }
    queueMicrotask(() => {
      if (active) setLoading(true);
    });
    service
      .get(id, controller.signal)
      .then((next) => {
        if (active) {
          accept(next);
          if (metaOutcome === "connected")
            setNotice(
              "Facebook and Instagram are connected. Continue setting up your shop.",
            );
          if (metaOutcome === "no_pages")
            setError(
              new ApiError(
                400,
                "META_PAGE_REQUIRED",
                "Meta did not return an eligible Facebook Page. Choose a Page you manage, then try connecting again.",
              ),
            );
          setStep(
            next.shop.status === "launched"
              ? 3
              : next.shop.onboardingStep === "shop"
                ? 1
                : next.shop.onboardingStep === "products"
                  ? 2
                  : 3,
          );
        }
      })
      .catch((e) => {
        if (active) setError(e as ApiError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled]);

  function change(name: keyof typeof initial, value: string) {
    setValues((v) => {
      const next = { ...v, [name]: value };
      if (name === "shopName" && !subdomainManuallyEdited)
        next.subdomain = suggestStorefrontSubdomain(value);
      return next;
    });
    if (name === "subdomain") {
      setSubdomainManuallyEdited(true);
      setChecked(false);
    }
    setNotice("");

    // Live error clearing for product fields
    if (
      name === "productName" &&
      value.trim().length >= 2 &&
      value.trim().length <= 160
    ) {
      setProductErrors((prev) => {
        const next = { ...prev };
        delete next.productName;
        return next;
      });
    } else if (
      name === "price" &&
      Number(value) > 0 &&
      Number(value) <= 100000000
    ) {
      setProductErrors((prev) => {
        const next = { ...prev };
        delete next.price;
        return next;
      });
    } else if (
      name === "stock" &&
      value !== "" &&
      Number(value) >= 0 &&
      Number(value) <= 1000000 &&
      Number.isInteger(Number(value))
    ) {
      setProductErrors((prev) => {
        const next = { ...prev };
        delete next.stock;
        return next;
      });
    }
  }

  function optionalText(value: string) {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }

  function issueFor(name: keyof typeof initial) {
    return error?.issues.find((issue) => {
      const path = issue.path.map(String);
      if (path[0] === name) return true;
      if (name === "productName" && path[0] === "name") return true;
      return path[0] === "policyDefaults" && path[1] === name;
    });
  }

  // Country selection with confirmation if dependent values were modified
  function handleCountrySelect(countryCodeOrName: string) {
    const target = findCountry(countryCodeOrName);
    if (!target) return;

    if (userModifiedCurrency || userModifiedLanguage) {
      setPendingCountryChange(target);
    } else {
      applyCountryChange(target, true);
    }
  }

  function applyCountryChange(country: CountryData, updateDefaults: boolean) {
    setValues((v) => ({
      ...v,
      country: country.code,
      currency: updateDefaults ? country.defaultCurrency : v.currency,
      language: updateDefaults ? country.defaultLanguage : v.language,
    }));
    if (updateDefaults) {
      setUserModifiedCurrency(false);
      setUserModifiedLanguage(false);
    }
    setPendingCountryChange(null);
  }

  function handleCurrencyChange(code: string) {
    setUserModifiedCurrency(true);
    change("currency", code);
  }

  function handleLanguageChange(lang: Language) {
    setUserModifiedLanguage(true);
    change("language", lang);
  }

  async function checkAddress() {
    if (values.subdomain.trim().length < 3) {
      setError(
        new ApiError(
          400,
          "VALIDATION_ERROR",
          "Use 3–40 characters for the website address.",
        ),
      );
      return;
    }
    setPending(true);
    setError(null);
    try {
      const result = await service.checkSubdomain(values.subdomain);
      change("subdomain", result.subdomain);
      setChecked(result.available);
      setNotice(
        result.available
          ? "This website address is available. It is reserved when you save."
          : `That website address is taken. Try ${result.suggestions.join(", ")}.`,
      );
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setPending(false);
    }
  }

  function chooseProductImage(file?: File) {
    if (!file) return;
    if (
      !/^image\/(png|jpeg|webp)$/i.test(file.type) ||
      file.size > 7 * 1024 * 1024
    ) {
      setError(
        new ApiError(
          400,
          "VALIDATION_ERROR",
          "Choose a PNG, JPG, or WebP image smaller than 7 MB.",
        ),
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      change("productImageUrl", String(reader.result ?? ""));
      setProductErrors((previous) => {
        const next = { ...previous };
        delete next.productImageUrl;
        return next;
      });
    };
    reader.readAsDataURL(file);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !enabled) return;

    // Step 2 product form pre-validation
    if (step === 2) {
      const checkResult = validateOnboardingFirstProduct(
        values.productName,
        values.price,
        values.stock,
        values.productImageUrl,
        values.productDescription,
      );
      if (!checkResult.isValid) {
        setProductErrors(checkResult.errors);
        if (checkResult.firstField) {
          const el = document.getElementById(`setup-${checkResult.firstField}`);
          el?.focus();
        }
        return;
      }
    }

    setPending(true);
    setError(null);
    setNotice("");
    try {
      let next: OnboardingState;
      if (step === 0)
        next = await service.start({
          shopName: values.shopName.trim(),
          subdomain: values.subdomain.trim(),
          category: values.category,
          country: values.country,
          currency: values.currency.toUpperCase(),
          language: values.language as Language,
        });
      else if (!state)
        throw new ApiError(400, "NO_SHOP", "Start or resume a shop first.");
      else if (step === 1)
        next = await service.updateShop(state.shop.id, {
          displayName: values.displayName.trim(),
          subdomain: values.subdomain,
          ...(values.address.trim() ? { address: values.address.trim() } : {}),
          ...(values.supportEmail.trim()
            ? { supportEmail: values.supportEmail.trim() }
            : {}),
          ...(values.supportPhone.trim()
            ? { supportPhone: values.supportPhone.trim() }
            : {}),
          policyDefaults: {
            deliveryCharge: Number(values.deliveryCharge),
            returnDays: Number(values.returnDays),
            codAllowed: values.codAllowed === "true",
            ...(optionalText(values.deliveryArea)
              ? { deliveryArea: optionalText(values.deliveryArea) }
              : {}),
            ...(optionalText(values.deliveryEstimate)
              ? { deliveryEstimate: optionalText(values.deliveryEstimate) }
              : {}),
            ...(optionalText(values.returnPolicy)
              ? { returnPolicy: optionalText(values.returnPolicy) }
              : {}),
          },
        });
      else if (step === 2)
        next = await service.addProduct(state.shop.id, {
          name: values.productName.trim(),
          price: Number(values.price),
          stock: Number(values.stock),
          imageUrl: values.productImageUrl.trim(),
          description: values.productDescription.trim(),
        });
      else {
        if (!launchConsent)
          throw new ApiError(
            400,
            "CONSENT_REQUIRED",
            "Confirm publication before launching.",
          );
        next = await service.launch(state.shop.id);
      }
      accept(next);
      setNotice(
        step === 6
          ? "Your storefront has been published."
          : "Saved to your shop.",
      );
      if (step === 2)
        setValues((v) => ({
          ...v,
          productName: "",
          productImageUrl: "",
          productDescription: "",
          price: "",
          stock: "",
        }));
      setStep(Math.min(3, step + 1));
      requestAnimationFrame(() => heading.current?.focus());
    } catch (e) {
      const err =
        e instanceof ApiError
          ? e
          : new ApiError(
              0,
              "UNEXPECTED",
              "Something interrupted the save. Reload the saved shop before retrying.",
            );

      // Map backend validation errors for product fields
      if (step === 2 && err.issues && err.issues.length > 0) {
        const errMap: Record<string, string> = {};
        err.issues.forEach((iss) => {
          const human = humanizeProductError(iss.path, iss.message);
          if (iss.path[0] === "name") errMap.productName = human.message;
          else if (iss.path[0] === "price") errMap.price = human.message;
          else if (iss.path[0] === "stock") errMap.stock = human.message;
          else if (iss.path[0] === "imageUrl")
            errMap.productImageUrl = "Add a valid product image.";
          else if (iss.path[0] === "description")
            errMap.productDescription =
              "Add a product description of at least 10 characters.";
        });
        if (Object.keys(errMap).length > 0) {
          setProductErrors(errMap);
        }
      }
      setError(err);
    } finally {
      setPending(false);
    }
  }

  function field(
    name: keyof typeof initial,
    label: string,
    options: {
      type?: string;
      required?: boolean;
      min?: number;
      max?: number;
      step?: string;
      minLength?: number;
      maxLength?: number;
    } = {},
  ) {
    const customError = productErrors[name];
    const issue = issueFor(name);
    const errorMessage = customError || (issue ? issue.message : undefined);
    const hasError = Boolean(errorMessage);

    return (
      <div className="setup-field">
        <label
          htmlFor={`setup-${name}`}
          className={hasError ? "text-danger" : undefined}
        >
          {label}
        </label>
        <input
          id={`setup-${name}`}
          name={name}
          type={options.type ?? "text"}
          value={values[name]}
          onChange={(e) => change(name, e.target.value)}
          disabled={pending}
          required={options.required ?? true}
          min={options.min}
          max={options.max}
          step={options.step}
          minLength={options.minLength}
          maxLength={options.maxLength ?? 200}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${name}-issue` : undefined}
        />
        {hasError && (
          <small id={`${name}-issue`} className="setup-field-error">
            {errorMessage}
          </small>
        )}
      </div>
    );
  }

  function addressPreview() {
    const candidate =
      values.subdomain || suggestStorefrontSubdomain(values.shopName);
    if (!candidate)
      return (
        <small className="field-hint">
          Your public address will be created from your shop name.
        </small>
      );
    return (
      <small className="field-hint">
        Customers will visit <code>{storefrontDisplayUrl(candidate)}</code>
      </small>
    );
  }

  const launched = state?.shop.status === "launched";

  // Build language lists based on selected country
  const suggestedLangs = selectedCountry.suggestedLanguages
    .map((code) => SUPPORTED_LANGUAGES.find((l) => l.code === code)!)
    .filter(Boolean);

  const otherLangs = SUPPORTED_LANGUAGES.filter(
    (l) => !selectedCountry.suggestedLanguages.includes(l.code),
  );

  return (
    <div className="setup-site">
      <header className="setup-header">
        <Link href="/" className="launch-brand">
          <Layers2 size={24} />
          easy shop.
        </Link>
        <Link href="/dashboard" className="launch-link">
          Workspace <ArrowRight size={15} />
        </Link>
      </header>

      <div
        className="setup-boundary"
        role="region"
        aria-label="Development setup availability"
      >
        <ShieldCheck size={15} />
        {enabled
          ? "Your shop setup · Progress is saved to your account."
          : "Shop setup is unavailable here until secure account access is connected."}
      </div>

      <main className="setup-layout">
        <nav className="setup-progress" aria-label="Shop setup steps">
          {steps.map((label, i) => (
            <button
              key={label}
              aria-current={step === i ? "step" : undefined}
              disabled={
                pending ||
                loading ||
                (Boolean(state) && i === 0) ||
                !enabled ||
                (!state && i > 0) ||
                (Boolean(launched) && i !== 3)
              }
              onClick={() => {
                setStep(i);
                setError(null);
              }}
            >
              <span>
                {state && i < step ? (
                  <Check size={14} />
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              {label}
            </button>
          ))}
        </nav>

        <section className="setup-main">
          <div className="setup-title">
            <span>Make it yours / {String(step + 1).padStart(2, "0")}</span>
            <h1 ref={heading} tabIndex={-1}>
              {launched
                ? "Your front door is open."
                : [
                    "A shop starts with you.",
                    "Tell customers how they can buy.",
                    "Add a product customers can understand.",
                    "Review the customer experience. Then launch.",
                  ][step]}
            </h1>
            <p>
              {launched
                ? "Your saved products are now available through the public storefront."
                : [
                    "Choose your store identity and customer-facing URL. Your account details are already saved.",
                    "Add support, delivery, payment, and returns details customers need before ordering.",
                    "Add a real product with a photo, price, availability, and clear description.",
                    "Preview the details customers will see. Launch makes this shop publicly readable.",
                  ][step]}
            </p>
          </div>

          {loading ? (
            <div role="status" className="setup-loading">
              Loading saved setup…
            </div>
          ) : (
            <>
              {error && (
                <div role="alert" className="setup-error">
                  <strong>{error.message}</strong>
                  {error.issues.length > 0 && (
                    <ul>
                      {error.issues.map((issue, i) => {
                        const human = humanizeProductError(
                          issue.path,
                          issue.message,
                        );
                        return <li key={i}>{human.message}</li>;
                      })}
                    </ul>
                  )}
                  {state && (
                    <button
                      type="button"
                      className="launch-link"
                      onClick={() => retrieve(state.shop.id)}
                      disabled={pending}
                    >
                      <RefreshCw size={14} /> Reload saved shop
                    </button>
                  )}
                </div>
              )}

              {notice && (
                <p role="status" className="setup-notice">
                  <Check size={16} />
                  {notice}
                </p>
              )}

              {launched ? (
                <div className="setup-complete">
                  <Store size={36} />
                  <h2>{state.shop.displayName}</h2>
                  <Link
                    href={storefrontUrl(state.shop.subdomain)}
                    className="launch-button"
                  >
                    Open storefront <ArrowRight size={16} />
                  </Link>
                  <Link href="/dashboard" className="launch-link">
                    Return to your workspace
                  </Link>
                  <p>
                    Store ID: <code>{state.shop.id}</code>
                  </p>
                  <small>
                    Checkout and live messaging are not connected. Template
                    metadata remains test-only.
                  </small>
                </div>
              ) : (
                <form onSubmit={save} noValidate aria-busy={pending}>
                  <fieldset disabled={pending || !enabled}>
                    <legend className="sr-only">{steps[step]} details</legend>

                    {/* Step 0: Store identity */}
                    {step === 0 && (
                      <>
                        <div className="setup-field-grid">
                          {field("shopName", "Shop name", {
                            minLength: 2,
                            maxLength: 120,
                          })}
                          {field("subdomain", "Website address", {
                            minLength: 3,
                            maxLength: 40,
                          })}
                          {addressPreview()}
                          <small className="field-hint">
                            This creates your storefront URL, not your business
                            location.
                          </small>
                        </div>

                        <button
                          type="button"
                          className="launch-link"
                          onClick={checkAddress}
                        >
                          {checked ? <Check size={14} /> : <Store size={14} />}{" "}
                          Check website address
                        </button>

                        <div className="setup-field-grid">
                          {field("category", "Business category", {
                            minLength: 2,
                            maxLength: 80,
                          })}

                          {/* Country selector */}
                          <div className="setup-field">
                            <label htmlFor="setup-country">Country</label>
                            <select
                              id="setup-country"
                              name="country"
                              aria-label="Country"
                              value={selectedCountry.code}
                              disabled={pending}
                              onChange={(e) =>
                                handleCountrySelect(e.target.value)
                              }
                            >
                              {COUNTRIES.map((c) => (
                                <option key={c.code} value={c.code}>
                                  {c.name} ({c.code})
                                </option>
                              ))}
                            </select>
                            <small className="field-hint">
                              Selected: {selectedCountry.name} · Code:{" "}
                              {selectedCountry.code}
                            </small>
                          </div>

                          {/* Currency selector */}
                          <div className="setup-field">
                            <label htmlFor="setup-currency">Currency</label>
                            <select
                              id="setup-currency"
                              name="currency"
                              aria-label="Currency"
                              value={values.currency}
                              disabled={pending}
                              onChange={(e) =>
                                handleCurrencyChange(e.target.value)
                              }
                            >
                              {CURRENCIES.map((c) => (
                                <option key={c.code} value={c.code}>
                                  {c.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Language selector */}
                          <div className="setup-field">
                            <label htmlFor="setup-language">
                              Primary customer language
                            </label>
                            <select
                              id="setup-language"
                              name="language"
                              aria-label="Primary customer language"
                              value={values.language}
                              disabled={pending}
                              onChange={(e) =>
                                handleLanguageChange(e.target.value as Language)
                              }
                            >
                              <optgroup
                                label={`Suggested for ${selectedCountry.name}`}
                              >
                                {suggestedLangs.map((l) => (
                                  <option key={l.code} value={l.code}>
                                    {l.label}
                                  </option>
                                ))}
                              </optgroup>
                              {otherLangs.length > 0 && (
                                <optgroup label="Other supported languages">
                                  {otherLangs.map((l) => (
                                    <option key={l.code} value={l.code}>
                                      {l.label}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                            <small className="field-hint">
                              Easy-Shop uses this as the default language for
                              storefront and AI-assisted customer replies where
                              supported.
                            </small>
                          </div>
                        </div>
                      </>
                    )}

                    {/* Step 1: Customer support, delivery and payment */}
                    {step === 1 && (
                      <>
                        <div className="setup-field-grid">
                          {field("displayName", "Display name", {
                            minLength: 1,
                          })}
                          {field("subdomain", "Website address", {
                            minLength: 3,
                            maxLength: 40,
                          })}
                          {addressPreview()}
                        </div>
                        {field("address", "Business location (optional)", {
                          required: false,
                        })}
                        <div className="setup-field-grid">
                          {field("supportEmail", "Support email", {
                            type: "email",
                            required: false,
                            maxLength: 200,
                          })}
                          {field("supportPhone", "Support phone or WhatsApp", {
                            type: "tel",
                            required: false,
                            minLength: 6,
                            maxLength: 30,
                          })}
                        </div>
                        <p className="setup-helper">
                          Add at least one support contact. Customers need a way
                          to reach the seller before ordering.
                        </p>
                        <div className="setup-field-grid">
                          {field("deliveryArea", "Where you deliver", {
                            required: false,
                            minLength: 2,
                            maxLength: 200,
                          })}
                          {field(
                            "deliveryEstimate",
                            "Estimated delivery time",
                            {
                              required: false,
                              minLength: 2,
                              maxLength: 200,
                            },
                          )}
                          {field("deliveryCharge", "Delivery charge", {
                            type: "number",
                            min: 0,
                            max: 100000,
                            step: "0.01",
                          })}
                          {field("returnDays", "Return window (days)", {
                            type: "number",
                            min: 0,
                            max: 365,
                            step: "1",
                          })}
                        </div>
                        <div className="setup-field">
                          <label htmlFor="setup-returnPolicy">
                            Returns and refunds policy
                          </label>
                          <textarea
                            id="setup-returnPolicy"
                            name="returnPolicy"
                            value={values.returnPolicy}
                            onChange={(event) =>
                              change("returnPolicy", event.target.value)
                            }
                            minLength={10}
                            maxLength={5000}
                            aria-invalid={Boolean(issueFor("returnPolicy"))}
                            aria-describedby={
                              issueFor("returnPolicy")
                                ? "returnPolicy-issue"
                                : undefined
                            }
                          />
                          {issueFor("returnPolicy") && (
                            <small
                              id="returnPolicy-issue"
                              className="setup-field-error"
                            >
                              {issueFor("returnPolicy")!.message}
                            </small>
                          )}
                          <small className="field-hint">
                            Explain when customers can return an item and how to
                            request a refund.
                          </small>
                        </div>
                        <label className="setup-check">
                          <input
                            type="checkbox"
                            checked={values.codAllowed === "true"}
                            onChange={(e) =>
                              change("codAllowed", String(e.target.checked))
                            }
                          />{" "}
                          Cash on delivery allowed
                        </label>
                        <p className="setup-helper">
                          Cash on delivery is the available checkout method.
                          Online payments can be connected later from settings.
                        </p>
                      </>
                    )}

                    {/* Step 2: First Product */}
                    {step === 2 && (
                      <>
                        {state && state.products.length > 0 && (
                          <div className="setup-saved-products">
                            {state.products.map((p) => (
                              <p key={p.id}>
                                <Package size={15} />
                                {p.name}
                                <span>
                                  {formatMoney(p.price, state.shop.currency)} ·{" "}
                                  {p.stock} in stock
                                </span>
                              </p>
                            ))}
                            <button
                              type="button"
                              className="launch-link"
                              onClick={() => setStep(3)}
                            >
                              Continue with saved products{" "}
                              <ArrowRight size={14} />
                            </button>
                          </div>
                        )}
                        {field("productName", "Product name", {
                          minLength: 2,
                          maxLength: 160,
                        })}
                        <div className="setup-field">
                          <label htmlFor="setup-productImage">
                            Primary product image
                          </label>
                          <input
                            id="setup-productImage"
                            name="productImage"
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(event) =>
                              chooseProductImage(event.target.files?.[0])
                            }
                            required={!values.productImageUrl}
                            aria-invalid={Boolean(
                              productErrors.productImageUrl,
                            )}
                            aria-describedby="product-image-help"
                          />
                          <small id="product-image-help" className="field-hint">
                            PNG, JPG, or WebP up to 7 MB. This is the image
                            customers see first.
                          </small>
                          {productErrors.productImageUrl && (
                            <small className="setup-field-error">
                              {productErrors.productImageUrl}
                            </small>
                          )}
                        </div>
                        <div className="setup-field">
                          <label htmlFor="setup-productDescription">
                            Product description
                          </label>
                          <textarea
                            id="setup-productDescription"
                            name="productDescription"
                            value={values.productDescription}
                            onChange={(event) =>
                              change("productDescription", event.target.value)
                            }
                            minLength={10}
                            maxLength={5000}
                            required
                            aria-invalid={Boolean(
                              productErrors.productDescription,
                            )}
                          />
                          <small className="field-hint">
                            Describe what the customer receives, key material or
                            size details, and anything important before
                            purchase.
                          </small>
                          {productErrors.productDescription && (
                            <small className="setup-field-error">
                              {productErrors.productDescription}
                            </small>
                          )}
                        </div>
                        <div className="setup-field-grid">
                          {field(
                            "price",
                            `Price (${state?.shop.currency ?? values.currency})`,
                            {
                              type: "number",
                              min: 0.01,
                              max: 100000000,
                              step: "0.01",
                            },
                          )}
                          {field("stock", "Opening stock", {
                            type: "number",
                            min: 0,
                            max: 1000000,
                            step: "1",
                          })}
                        </div>
                        <p className="setup-helper">
                          This creates a default variant and opening stock. You
                          can add more photos, variants, and delivery details
                          from Products after launch.
                        </p>
                      </>
                    )}

                    {/* Step 5: Template */}
                    {false && step === 5 && (
                      <div className="setup-radio-group">
                        {templates.length === 0 ? (
                          <p>
                            No template references are available. Reload setup
                            to retry.
                          </p>
                        ) : (
                          templates.map((t) => (
                            <label key={t.id}>
                              <input
                                required
                                type="radio"
                                name="template"
                                value={t.id}
                                checked={values.templateId === t.id}
                                onChange={(e) =>
                                  change("templateId", e.target.value)
                                }
                              />
                              <span>
                                <strong>{t.name}</strong>
                                <small>{t.notes}</small>
                                <em>
                                  {t.status.replaceAll("_", " ")} · {t.license}
                                </em>
                              </span>
                            </label>
                          ))
                        )}
                        {state?.products.length ? (
                          <button
                            type="button"
                            className="launch-link"
                            onClick={() => setStep(6)}
                          >
                            Continue without a template reference
                          </button>
                        ) : null}
                      </div>
                    )}

                    {/* Step 3: Launch Review */}
                    {step === 3 && state && (
                      <>
                        <dl className="setup-review">
                          <div>
                            <dt>Shop</dt>
                            <dd>{state.shop.displayName}</dd>
                          </div>
                          <div>
                            <dt>Storefront URL</dt>
                            <dd>
                              {storefrontDisplayUrl(state.shop.subdomain)}
                            </dd>
                          </div>
                          <div>
                            <dt>Catalog</dt>
                            <dd>{state.products.length} saved products</dd>
                          </div>
                          <div>
                            <dt>Customer support</dt>
                            <dd>
                              {state.shop.supportEmail ??
                                state.shop.supportPhone ??
                                "Not set"}
                            </dd>
                          </div>
                          <div>
                            <dt>Delivery</dt>
                            <dd>
                              {state.shop.policyDefaults.deliveryArea ??
                                "Not set"}{" "}
                              ·{" "}
                              {state.shop.policyDefaults.deliveryEstimate ??
                                "Not set"}
                            </dd>
                          </div>
                        </dl>
                        {state.launchChecklist.blockers.map((b) => (
                          <p key={b} className="setup-field-error">
                            {b}
                          </p>
                        ))}
                        <Link
                          href={`${storefrontUrl(state.shop.subdomain)}?preview=true`}
                          className="launch-link"
                          target="_blank"
                        >
                          Preview as a customer <ArrowRight size={14} />
                        </Link>
                        <label className="setup-check">
                          <input
                            type="checkbox"
                            checked={launchConsent}
                            onChange={(e) => setLaunchConsent(e.target.checked)}
                            required
                          />{" "}
                          Publish this shop and its products to the public
                          storefront.
                        </label>
                      </>
                    )}

                    {/* Action Buttons */}
                    <div className="setup-actions">
                      {step > 0 && (
                        <button
                          type="button"
                          className="launch-link"
                          onClick={() => setStep(step - 1)}
                        >
                          <ArrowLeft size={15} /> Back
                        </button>
                      )}
                      <button
                        className="launch-button"
                        disabled={
                          pending ||
                          !enabled ||
                          (step === 3 &&
                            (!state?.launchChecklist.canLaunch ||
                              !launchConsent))
                        }
                      >
                        {pending
                          ? "Saving…"
                          : step === 3
                            ? "Launch storefront"
                            : step === 0
                              ? "Create shop"
                              : "Save & continue"}
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  </fieldset>
                </form>
              )}

              {!launched && (
                <details className="setup-resume">
                  <summary>Resume a saved shop</summary>
                  <label htmlFor="resume-id">Saved shop ID</label>
                  <input
                    id="resume-id"
                    value={resume}
                    onChange={(e) => setResume(e.target.value)}
                    placeholder="Shop ID from your saved URL"
                  />
                  <button
                    type="button"
                    className="launch-link"
                    disabled={pending || !enabled}
                    onClick={() => retrieve(resume)}
                  >
                    Load saved shop <ArrowRight size={14} />
                  </button>
                  <small>
                    Saved changes are stored in the backend. Unsaved fields stay
                    in this page while you work.
                  </small>
                </details>
              )}
            </>
          )}
        </section>

        <aside className="setup-preview">
          <span>Store preview</span>
          <div className="setup-preview-phone">
            <div className="preview-speaker" />
            <div className="setup-preview-brand">
              {state
                ? values.displayName || state.shop.displayName
                : values.shopName || "Your shop name"}
            </div>
            <div className="setup-preview-cover">
              <Store size={32} />
              <p>
                A place for
                <br />
                your products.
              </p>
            </div>
            <div className="setup-preview-product">
              <Package size={25} />
              <strong>
                {values.productName ||
                  state?.products[0]?.name ||
                  "Your first product"}
              </strong>
              <span>
                {values.price
                  ? formatMoney(
                      Number(values.price),
                      state?.shop.currency ?? values.currency,
                    )
                  : state?.products[0]
                    ? formatMoney(state.products[0].price, state.shop.currency)
                    : "Your price, clearly shown"}
              </span>
            </div>
          </div>
          <p>
            Preview updates as you type.
            <br />
            Saved details power your storefront.
          </p>
          {state && <code className="setup-id">Shop ID: {state.shop.id}</code>}
        </aside>
      </main>

      {/* Confirmation modal when changing country with modified dependent values */}
      {pendingCountryChange && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-country-title"
          className="setup-confirm-overlay"
        >
          <div className="setup-confirm-modal">
            <h3 id="confirm-country-title">
              Update defaults for {pendingCountryChange.name}?
            </h3>
            <p>
              You previously customized your currency or primary language.
              Changing country to {pendingCountryChange.name} can update your
              currency to{" "}
              <strong>{pendingCountryChange.defaultCurrency}</strong> and
              language to{" "}
              <strong>
                {
                  SUPPORTED_LANGUAGES.find(
                    (l) => l.code === pendingCountryChange.defaultLanguage,
                  )?.label
                }
              </strong>
              .
            </p>
            <div className="setup-confirm-actions">
              <button
                type="button"
                className="launch-button"
                onClick={() => applyCountryChange(pendingCountryChange, true)}
              >
                Update defaults
              </button>
              <button
                type="button"
                className="launch-button secondary"
                onClick={() => applyCountryChange(pendingCountryChange, false)}
              >
                Keep custom settings
              </button>
              <button
                type="button"
                className="launch-link"
                onClick={() => setPendingCountryChange(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
