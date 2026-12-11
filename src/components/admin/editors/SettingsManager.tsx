"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  MapPin,
  Phone,
  Plus,
  Save,
  Video,
} from "lucide-react";
import type { MediaAssetItem } from "@/lib/media-library";
import type { OfficeLocation, SiteSettingsItem, Stat } from "@/types";
import {
  saveOfficeLocationAction,
  saveSiteSettingsBatchAction,
  saveStatAction,
} from "@/app/admin/actions/settings";
import { MediaPicker } from "@/components/admin/MediaPicker";
import {
  StatusBanner,
  useUnsavedChangesWarning,
  type AdminBannerMessage,
} from "@/components/admin/StatusBanner";

type SettingsTab = "identity" | "contact" | "offices" | "stats" | "media_footer";

interface SettingsManagerProps {
  initialSettings: SiteSettingsItem[];
  initialOffices: OfficeLocation[];
  initialStats: Stat[];
  mediaAssets: MediaAssetItem[];
}

export function SettingsManager({
  initialSettings,
  initialOffices,
  initialStats,
  mediaAssets,
}: SettingsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<SettingsTab>("identity");
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);

  const initialMap = useMemo(() => {
    const out: Record<string, string> = {};
    for (const s of initialSettings) {
      out[s.settingKey] = s.settingValue;
    }
    return out;
  }, [initialSettings]);

  const [values, setValues] = useState<Record<string, string>>(initialMap);

  // Sync if props refresh from server
  const [prevSettingsRef, setPrevSettingsRef] = useState(initialSettings);
  if (prevSettingsRef !== initialSettings) {
    setPrevSettingsRef(initialSettings);
    const nextMap: Record<string, string> = {};
    for (const s of initialSettings) {
      nextMap[s.settingKey] = s.settingValue;
    }
    setValues(nextMap);
  }

  const isSettingsDirty = useMemo(() => {
    for (const s of initialSettings) {
      if ((values[s.settingKey] ?? "") !== s.settingValue) return true;
    }
    return false;
  }, [initialSettings, values]);

  // Office editing state
  const [selectedOfficeId, setSelectedOfficeId] = useState<number | "new">(
    initialOffices[0]?.id ?? "new",
  );
  const currentOffice =
    selectedOfficeId === "new"
      ? null
      : initialOffices.find((o) => o.id === selectedOfficeId) ?? initialOffices[0] ?? null;

  const [officeForm, setOfficeForm] = useState(() => ({
    id: currentOffice?.id,
    name: currentOffice?.name ?? "",
    officeTitle: currentOffice?.officeTitle ?? "",
    badgeLabel: currentOffice?.badgeLabel ?? "Head Office",
    areaLabel: currentOffice?.areaLabel ?? "",
    addressLine1: currentOffice?.addressLine1 ?? "",
    addressLine2: currentOffice?.addressLine2 ?? "",
    addressLine3: currentOffice?.addressLine3 ?? "",
    locality: currentOffice?.locality ?? "",
    region: currentOffice?.region ?? "",
    postalCode: currentOffice?.postalCode ?? "",
    countryCode: currentOffice?.countryCode ?? "IN",
    phonePrimary: currentOffice?.phonePrimary ?? "",
    phoneSecondary: currentOffice?.phoneSecondary ?? "",
    email: currentOffice?.email ?? "",
    imageUrl: currentOffice?.image.src ?? "",
    imageAlt: currentOffice?.image.alt ?? "",
    imagePublicId: currentOffice?.image.publicId ?? null,
    mapsSearchUrl: currentOffice?.mapsSearchUrl ?? "",
    mapsEmbedUrl: currentOffice?.mapsEmbedUrl ?? "",
    isPrimary: currentOffice?.isPrimary ?? initialOffices.length === 0,
    isActive: currentOffice?.isActive ?? true,
    displayOrder: currentOffice?.displayOrder ?? 1,
  }));

  const loadOfficeIntoForm = (office: OfficeLocation | null) => {
    if (!office) {
      setSelectedOfficeId("new");
      setOfficeForm({
        id: undefined,
        name: "",
        officeTitle: "",
        badgeLabel: "Branch Office",
        areaLabel: "",
        addressLine1: "",
        addressLine2: "",
        addressLine3: "",
        locality: "",
        region: "",
        postalCode: "",
        countryCode: "IN",
        phonePrimary: "",
        phoneSecondary: "",
        email: "",
        imageUrl: "",
        imageAlt: "",
        imagePublicId: null,
        mapsSearchUrl: "",
        mapsEmbedUrl: "",
        isPrimary: false,
        isActive: true,
        displayOrder: initialOffices.length + 1,
      });
      return;
    }
    setSelectedOfficeId(office.id);
    setOfficeForm({
      id: office.id,
      name: office.name,
      officeTitle: office.officeTitle,
      badgeLabel: office.badgeLabel,
      areaLabel: office.areaLabel,
      addressLine1: office.addressLine1,
      addressLine2: office.addressLine2 ?? "",
      addressLine3: office.addressLine3 ?? "",
      locality: office.locality,
      region: office.region,
      postalCode: office.postalCode,
      countryCode: office.countryCode,
      phonePrimary: office.phonePrimary ?? "",
      phoneSecondary: office.phoneSecondary ?? "",
      email: office.email ?? "",
      imageUrl: office.image.src,
      imageAlt: office.image.alt,
      imagePublicId: office.image.publicId ?? null,
      mapsSearchUrl: office.mapsSearchUrl,
      mapsEmbedUrl: office.mapsEmbedUrl ?? "",
      isPrimary: office.isPrimary,
      isActive: office.isActive,
      displayOrder: office.displayOrder,
    });
  };

  // Stats inline state
  const [statDrafts, setStatDrafts] = useState<
    Record<
      number,
      { value: number; suffix: string; label: string; description: string; displayOrder: number; isActive: boolean }
    >
  >(() => {
    const init: Record<
      number,
      { value: number; suffix: string; label: string; description: string; displayOrder: number; isActive: boolean }
    > = {};
    for (const st of initialStats) {
      if (st.dbId) {
        init[st.dbId] = {
          value: st.value,
          suffix: st.suffix ?? "",
          label: st.label,
          description: st.description ?? "",
          displayOrder: st.displayOrder ?? 1,
          isActive: st.isActive ?? true,
        };
      }
    }
    return init;
  });

  useUnsavedChangesWarning(isSettingsDirty);

  const settingsForGroups = (groups: string[]) =>
    initialSettings.filter((s) => groups.includes(s.settingGroup));

  const handleSaveSettingsGroup = (groups: string[]) => {
    const items = settingsForGroups(groups);
    const payload = items.map((s) => ({
      settingKey: s.settingKey,
      settingValue: values[s.settingKey] ?? s.settingValue,
    }));
    startTransition(async () => {
      const res = await saveSiteSettingsBatchAction(payload);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  };

  const handleSaveOffice = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveOfficeLocationAction(officeForm);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  };

  const handleSaveStat = (dbId: number) => {
    const draft = statDrafts[dbId];
    if (!draft) return;
    startTransition(async () => {
      const res = await saveStatAction({ id: dbId, ...draft });
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof Building2 }[] = [
    { id: "identity", label: "Company Identity", icon: Building2 },
    { id: "contact", label: "Contact, WhatsApp & Email", icon: Phone },
    { id: "offices", label: "Office Locations", icon: MapPin },
    { id: "stats", label: "Statistics", icon: BarChart3 },
    { id: "media_footer", label: "Video, Footer & Disclaimers", icon: Video },
  ];

  const renderSettingInput = (item: SiteSettingsItem) => {
    const val = values[item.settingKey] ?? "";
    const isLong = item.valueType === "textarea" || val.length > 90;
    return (
      <div key={item.settingKey} className="space-y-1.5">
        <label
          htmlFor={`setting-${item.settingKey}`}
          className="block text-sm font-medium text-navy-deep"
        >
          {item.label}
        </label>
        {isLong ? (
          <textarea
            id={`setting-${item.settingKey}`}
            rows={3}
            value={val}
            onChange={(e) => setValues({ ...values, [item.settingKey]: e.target.value })}
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
          />
        ) : (
          <input
            id={`setting-${item.settingKey}`}
            type={item.valueType === "email" ? "email" : "text"}
            value={val}
            onChange={(e) => setValues({ ...values, [item.settingKey]: e.target.value })}
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
          />
        )}
        {item.description && <p className="text-xs text-muted">{item.description}</p>}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-white p-2.5 shadow-xs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-navy text-white shadow-xs"
                  : "text-body hover:bg-surface hover:text-navy-deep"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Identity */}
      {activeTab === "identity" && (
        <div className="rounded-2xl border border-line bg-white p-6 shadow-xs">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="!text-lg !font-semibold text-navy-deep">Company Identity</h2>
              <p className="text-xs text-muted">
                Brand name, tagline, website URL, and global organization description.
              </p>
            </div>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSaveSettingsGroup(["identity"])}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-red px-4 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {isPending ? "Saving..." : "Save Identity"}
            </button>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {settingsForGroups(["identity"]).map(renderSettingInput)}
          </div>
        </div>
      )}

      {/* Tab 2: Contact, WhatsApp & Email */}
      {activeTab === "contact" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-line bg-white p-6 shadow-xs">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <h2 className="!text-lg !font-semibold text-navy-deep">
                  Phone Numbers & Email
                </h2>
                <p className="text-xs text-muted">
                  Updates header hotline links, contact page buttons, footer links, and schema.org metadata.
                </p>
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleSaveSettingsGroup(["contact", "whatsapp"])}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-red px-4 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark disabled:opacity-60"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {isPending ? "Saving..." : "Save Contact & WhatsApp"}
              </button>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {settingsForGroups(["contact", "whatsapp"]).map(renderSettingInput)}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Office Locations */}
      {activeTab === "offices" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-xs">
            <div className="flex flex-wrap gap-2">
              {initialOffices.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => loadOfficeIntoForm(o)}
                  className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    selectedOfficeId === o.id
                      ? "bg-navy text-white"
                      : "border border-line bg-surface/60 text-body hover:bg-surface"
                  }`}
                >
                  {o.officeTitle}
                  {o.isPrimary ? " (Primary)" : ""}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => loadOfficeIntoForm(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy px-3.5 py-2 text-sm font-semibold text-navy hover:bg-navy hover:text-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Office
            </button>
          </div>

          <form
            onSubmit={handleSaveOffice}
            className="space-y-5 rounded-2xl border border-line bg-white p-6 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-line pb-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                {officeForm.id ? `Edit ${officeForm.officeTitle}` : "New Office Location"}
              </h2>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-red px-4 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark disabled:opacity-60"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {isPending ? "Saving..." : "Save Office"}
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Legal / Display Office Name *
                </label>
                <input
                  type="text"
                  required
                  value={officeForm.name}
                  onChange={(e) => setOfficeForm({ ...officeForm, name: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Short Office Title *
                </label>
                <input
                  type="text"
                  required
                  value={officeForm.officeTitle}
                  onChange={(e) => setOfficeForm({ ...officeForm, officeTitle: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">Badge Label *</label>
                <input
                  type="text"
                  required
                  value={officeForm.badgeLabel}
                  onChange={(e) => setOfficeForm({ ...officeForm, badgeLabel: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">Area Label *</label>
                <input
                  type="text"
                  required
                  value={officeForm.areaLabel}
                  onChange={(e) => setOfficeForm({ ...officeForm, areaLabel: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  required
                  value={officeForm.addressLine1}
                  onChange={(e) => setOfficeForm({ ...officeForm, addressLine1: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Address Line 2
                </label>
                <input
                  type="text"
                  value={officeForm.addressLine2}
                  onChange={(e) => setOfficeForm({ ...officeForm, addressLine2: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Address Line 3
                </label>
                <input
                  type="text"
                  value={officeForm.addressLine3}
                  onChange={(e) => setOfficeForm({ ...officeForm, addressLine3: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">City *</label>
                  <input
                    type="text"
                    required
                    value={officeForm.locality}
                    onChange={(e) => setOfficeForm({ ...officeForm, locality: e.target.value })}
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">State *</label>
                  <input
                    type="text"
                    required
                    value={officeForm.region}
                    onChange={(e) => setOfficeForm({ ...officeForm, region: e.target.value })}
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">
                    Postal Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={officeForm.postalCode}
                    onChange={(e) => setOfficeForm({ ...officeForm, postalCode: e.target.value })}
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">
                    Country Code
                  </label>
                  <input
                    type="text"
                    value={officeForm.countryCode}
                    onChange={(e) => setOfficeForm({ ...officeForm, countryCode: e.target.value })}
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">Office Email</label>
                <input
                  type="email"
                  value={officeForm.email}
                  onChange={(e) => setOfficeForm({ ...officeForm, email: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Primary Office Phone
                </label>
                <input
                  type="text"
                  value={officeForm.phonePrimary}
                  onChange={(e) => setOfficeForm({ ...officeForm, phonePrimary: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Secondary Office Phone
                </label>
                <input
                  type="text"
                  value={officeForm.phoneSecondary}
                  onChange={(e) => setOfficeForm({ ...officeForm, phoneSecondary: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Google Maps Link *
                </label>
                <input
                  type="url"
                  required
                  value={officeForm.mapsSearchUrl}
                  onChange={(e) => setOfficeForm({ ...officeForm, mapsSearchUrl: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Google Maps Embed URL
                </label>
                <input
                  type="url"
                  value={officeForm.mapsEmbedUrl}
                  onChange={(e) => setOfficeForm({ ...officeForm, mapsEmbedUrl: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>
            </div>

            <MediaPicker
              key={officeForm.id ?? "office-new"}
              label="Office Photograph"
              category="offices"
              value={officeForm.imageUrl}
              altValue={officeForm.imageAlt}
              publicIdValue={officeForm.imagePublicId}
              onChangeUrl={(url) =>
                setOfficeForm((prev) => ({ ...prev, imageUrl: url }))
              }
              onChangeAlt={(alt) =>
                setOfficeForm((prev) => ({ ...prev, imageAlt: alt }))
              }
              onChangePublicId={(pid) =>
                setOfficeForm((prev) => ({ ...prev, imagePublicId: pid }))
              }
              onChangeMedia={({ url, publicId }) =>
                setOfficeForm((prev) => ({
                  ...prev,
                  imageUrl: url,
                  imagePublicId: publicId,
                }))
              }
              assets={mediaAssets}
              required
              idPrefix="office-media"
            />

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2 text-sm font-medium text-navy-deep">
                <input
                  type="checkbox"
                  checked={officeForm.isPrimary}
                  onChange={(e) => setOfficeForm({ ...officeForm, isPrimary: e.target.checked })}
                  className="h-4 w-4 rounded border-line text-navy"
                />
                Primary Head Office
              </label>
              <label className="flex items-center gap-2 text-sm font-medium text-navy-deep">
                <input
                  type="checkbox"
                  checked={officeForm.isActive}
                  onChange={(e) => setOfficeForm({ ...officeForm, isActive: e.target.checked })}
                  className="h-4 w-4 rounded border-line text-navy"
                />
                Active on Website
              </label>
            </div>
          </form>
        </div>
      )}

      {/* Tab 4: Statistics */}
      {activeTab === "stats" && (
        <div className="grid gap-4 md:grid-cols-2">
          {initialStats.map((st) => {
            const dbId = st.dbId!;
            const draft = statDrafts[dbId] ?? {
              value: st.value,
              suffix: st.suffix ?? "",
              label: st.label,
              description: st.description ?? "",
              displayOrder: st.displayOrder ?? 1,
              isActive: st.isActive ?? true,
            };
            return (
              <div
                key={st.id}
                className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <div>
                    <h3 className="!text-base !font-semibold text-navy-deep">{draft.label}</h3>
                    <p className="text-xs text-muted">Key: {st.id}</p>
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleSaveStat(dbId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-deep disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Save
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">Value</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.value}
                      onChange={(e) =>
                        setStatDrafts({
                          ...statDrafts,
                          [dbId]: { ...draft, value: Number(e.target.value) },
                        })
                      }
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">Suffix</label>
                    <input
                      type="text"
                      maxLength={16}
                      value={draft.suffix}
                      onChange={(e) =>
                        setStatDrafts({
                          ...statDrafts,
                          [dbId]: { ...draft, suffix: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">Order</label>
                    <input
                      type="number"
                      min={1}
                      value={draft.displayOrder}
                      onChange={(e) =>
                        setStatDrafts({
                          ...statDrafts,
                          [dbId]: { ...draft, displayOrder: Number(e.target.value) },
                        })
                      }
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Display Label
                  </label>
                  <input
                    type="text"
                    value={draft.label}
                    onChange={(e) =>
                      setStatDrafts({
                        ...statDrafts,
                        [dbId]: { ...draft, label: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={draft.description}
                    onChange={(e) =>
                      setStatDrafts({
                        ...statDrafts,
                        [dbId]: { ...draft, description: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-navy-deep">
                  <input
                    type="checkbox"
                    checked={draft.isActive}
                    onChange={(e) =>
                      setStatDrafts({
                        ...statDrafts,
                        [dbId]: { ...draft, isActive: e.target.checked },
                      })
                    }
                    className="h-4 w-4 rounded border-line text-navy"
                  />
                  Show statistic on website
                </label>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 5: Video, Footer & Disclaimers */}
      {activeTab === "media_footer" && (
        <div className="rounded-2xl border border-line bg-white p-6 shadow-xs">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="!text-lg !font-semibold text-navy-deep">
                Video, Footer & Intake Disclaimers
              </h2>
              <p className="text-xs text-muted">
                YouTube tour video configuration, intake disclaimer banner, and footer copy.
              </p>
            </div>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSaveSettingsGroup(["video", "intake", "footer", "general"])}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-red px-4 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {isPending ? "Saving..." : "Save Media & Footer"}
            </button>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {settingsForGroups(["video", "intake", "footer", "general"]).map(renderSettingInput)}
          </div>
        </div>
      )}
    </div>
  );
}
