import React, { useEffect, useMemo, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { getOfficialStoreProducts, WaslaApiError } from "./src/api";
import type { OfficialStoreProduct } from "./src/api";
import { authClient } from "./src/auth-client";
import { disablePushNotifications, enablePushNotifications } from "./src/push-notifications";
import { getMyProfile, updateMyProfile, type WaslaProfile } from "./src/profile";
import BusinessHub from "./src/BusinessHub";
import MemberStorefront from "./src/MemberStorefront";
import MessagesCenter from "./src/MessagesCenter";
import NotificationsCenter from "./src/NotificationsCenter";
import AIWorkspace from "./src/AIWorkspace";
import TradeCenter from "./src/TradeCenter";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  ActivityIndicator,
  Image,
  View,
} from "react-native";

type Language = "ar" | "en";
type AppTab = "home" | "shops" | "business" | "trade" | "messages" | "ai" | "notifications";

const copy = {
  ar: {
    direction: "rtl" as const,
    language: "English",
    eyebrow: "منصة التجارة والأعمال العالمية",
    title: "كل أعمالك التجارية، في مكان واحد.",
    subtitle: "اكتشف المنتجات والمتاجر والفرص التجارية، وتواصل مع مجتمع الأعمال عبر WASLA.",
    explore: "استكشاف المنصة",
    shops: "المتاجر",
    business: "الأعمال والموردون",
    trade: "الفرص التجارية",
    messages: "الرسائل",
    account: "حساب موحد",
    footer: "وصلة تجمع عالم التجارة والأعمال.",
    setup: "كتالوج المتجر الرسمي مرتبط بواجهة WASLA API.",
    country: "رمز دولة التوصيل (مثلاً TR أو US)",
    load: "عرض المنتجات",
    loading: "جارٍ تحميل المنتجات...",
    empty: "لا توجد منتجات معتمدة لهذه الدولة حالياً.",
    error: "تعذر الاتصال بالكتالوج. حاول مرة أخرى لاحقاً.",
    price: "السعر",
    available: "متوفر",
    limited: "توفر محدود",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    signIn: "تسجيل الدخول",
    createAccount: "إنشاء حساب جديد",
    haveAccount: "لديك حساب؟ تسجيل الدخول",
    fullName: "الاسم الكامل",
    accountType: "نوع الحساب",
    buyer: "مشتري",
    company: "شركة",
    supplier: "مورد",
    manufacturer: "مصنع",
    trader: "تاجر",
    brand: "علامة تجارية",
    signUpSuccess: "إذا كان البريد بحاجة إلى التحقق، فسنرسل إليه رسالة. افحص الوارد والرسائل غير المرغوب فيها.",
    verificationEmailError: "تعذر إرسال رسالة التحقق الآن. لم يكتمل التفعيل؛ يمكنك إعادة المحاولة.",
    resendVerification: "إعادة إرسال رسالة التحقق",
    signUpError: "تعذر إنشاء الحساب. تحقق من البيانات أو أن البريد مستخدم مسبقاً.",
    signOut: "تسجيل الخروج",
    signedIn: "تم تسجيل الدخول",
    authError: "تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.",
    forgotPassword: "نسيت كلمة المرور؟",
    resetEmailSent: "إذا كان البريد مسجلاً، فسيصلك رابط آمن لاستعادة كلمة المرور.",
    resetEmailError: "تعذر إرسال رابط الاستعادة. حاول مرة أخرى.",
    profile: "الملف الشخصي",
    loadProfile: "تحميل الملف الشخصي",
    displayName: "الاسم",
    avatar: "رابط الصورة (HTTPS) أو اختر من الهاتف",
    chooseAvatar: "اختيار صورة من الهاتف",
    removeAvatar: "إزالة الصورة",
    imagePermission: "اسمح لوصلة بالوصول إلى الصور لاختيار صورة شخصية.",
    imageInvalid: "اختر صورة JPG أو PNG أو WEBP بحجم مناسب.",
    bio: "نبذة عنك",
    website: "الموقع الإلكتروني",
    saveProfile: "حفظ التعديلات",
    profileSaved: "تم حفظ الملف الشخصي بنجاح.",
    profileError: "تعذر تحميل أو حفظ الملف الشخصي.",
    profileHint: "بياناتك الشخصية لا تظهر إلا بعد تسجيل الدخول.",
    enableNotifications: "تفعيل إشعارات الهاتف",
    notificationsEnabled: "تم تفعيل إشعارات الهاتف على هذا الجهاز.",
    notificationsError: "تعذر تفعيل الإشعارات. تحقق من الأذونات وإعداد التطبيق."
  },
  en: {
    direction: "ltr" as const,
    language: "العربية",
    eyebrow: "GLOBAL COMMERCE & BUSINESS",
    title: "Your business world, connected.",
    subtitle: "Discover products, stores, and trade opportunities, and connect with the business community through WASLA.",
    explore: "Explore WASLA",
    shops: "Shops",
    business: "Businesses & suppliers",
    trade: "Trade opportunities",
    messages: "Messages",
    account: "One unified account",
    footer: "WASLA connects commerce and business.",
    setup: "The official store catalogue is connected to the WASLA API.",
    country: "Delivery country code (e.g. TR or US)",
    load: "Load products",
    loading: "Loading products...",
    empty: "No approved products are currently available for this country.",
    error: "Could not connect to the catalogue. Please try again.",
    price: "Price",
    available: "Available",
    limited: "Limited availability",
    email: "Email address",
    password: "Password",
    signIn: "Sign in",
    createAccount: "Create account",
    haveAccount: "Already have an account? Sign in",
    fullName: "Full name",
    accountType: "Account type",
    buyer: "Buyer",
    company: "Company",
    supplier: "Supplier",
    manufacturer: "Manufacturer",
    trader: "Trader",
    brand: "Brand",
    signUpSuccess: "If this email needs verification, a message will be sent. Check your inbox and spam folder.",
    verificationEmailError: "We could not send the verification email right now. Activation is not complete; you can retry.",
    resendVerification: "Resend verification email",
    signUpError: "Could not create the account. Check the details or whether the email is already registered.",
    signOut: "Sign out",
    signedIn: "You are signed in",
    authError: "Sign-in failed. Check your email and password.",
    forgotPassword: "Forgot password?",
    resetEmailSent: "If the email is registered, a secure password reset link will be sent.",
    resetEmailError: "Could not send the reset link. Please try again.",
    profile: "My profile",
    loadProfile: "Load profile",
    displayName: "Display name",
    avatar: "Profile image URL (HTTPS) or choose from device",
    chooseAvatar: "Choose photo from device",
    removeAvatar: "Remove photo",
    imagePermission: "Allow WASLA to access your photos to choose a profile picture.",
    imageInvalid: "Choose a JPG, PNG or WEBP image within the supported size limit.",
    bio: "About you",
    website: "Website",
    saveProfile: "Save changes",
    profileSaved: "Your profile was saved.",
    profileError: "Could not load or save your profile.",
    profileHint: "Your profile details are available after sign-in.",
    enableNotifications: "Enable phone notifications",
    notificationsEnabled: "Phone notifications are enabled on this device.",
    notificationsError: "Could not enable notifications. Check permissions and app setup."
  }
};

const modules = [
  { key: "shops", icon: "▦" },
  { key: "business", icon: "◈" },
  { key: "trade", icon: "⇄" },
  { key: "messages", icon: "✉" }
] as const;

export default function App() {
  const [language, setLanguage] = useState<Language>("ar");
  const [activeTab, setActiveTab] = useState<AppTab>("home");
  const t = useMemo(() => copy[language], [language]);
  const rtl = t.direction === "rtl";
  const [country, setCountry] = useState("TR");
  const [products, setProducts] = useState<OfficialStoreProduct[]>([]);
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [catalogueError, setCatalogueError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [registrationName, setRegistrationName] = useState("");
  const [registrationType, setRegistrationType] = useState<"buyer" | "company" | "supplier" | "manufacturer" | "trader" | "brand">("buyer");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [verificationRetry, setVerificationRetry] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [profile, setProfile] = useState<WaslaProfile | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [avatarReference, setAvatarReference] = useState("");
  const [bio, setBio] = useState("");
  const [website, setWebsite] = useState("");
  const [pushBusy, setPushBusy] = useState(false);
  const [pushToken, setPushToken] = useState("");
  const [pushMessage, setPushMessage] = useState("");
  const { data: session, isPending: sessionLoading } = authClient.useSession();

  async function handlePasswordReset() {
    if (!email.trim() || resetBusy || authBusy) return;
    setResetBusy(true);
    setAuthError("");
    try {
      const webBase = (process.env.EXPO_PUBLIC_WASLA_WEB_URL || "https://wasla-web-4a64.onrender.com").replace(/\/+$/, "");
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${webBase}/reset-password`,
      });
      setAuthError(result.error ? t.resetEmailError : t.resetEmailSent);
    } catch {
      setAuthError(t.resetEmailError);
    } finally {
      setResetBusy(false);
    }
  }

  async function handleResendVerification() {
    if (!email.trim() || authBusy) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const result = await authClient.sendVerificationEmail({ email: email.trim(), callbackURL: "https://wasla.trade" });
      if (result.error) {
        setAuthError(t.verificationEmailError);
        setVerificationRetry(true);
      } else {
        setAuthError(t.signUpSuccess);
        setVerificationRetry(false);
      }
    } catch {
      setAuthError(t.verificationEmailError);
      setVerificationRetry(true);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignUp() {
    if (!email.trim() || !password || !registrationName.trim() || authBusy) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const input = {
        email: email.trim(),
        password,
        name: registrationName.trim(),
        registrationType,
        preferredLocale: language,
      } as Parameters<typeof authClient.signUp.email>[0];
      const result = await authClient.signUp.email(input);
      if (result.error) setAuthError(t.signUpError);
      else {
        setPassword("");
        setAuthMode("signin");
        try {
          const verification = await authClient.sendVerificationEmail({ email: input.email, callbackURL: "https://wasla.trade" });
          if (verification.error) {
            setAuthError(t.verificationEmailError);
            setVerificationRetry(true);
          } else {
            setAuthError(t.signUpSuccess);
            setVerificationRetry(false);
          }
        } catch {
          setAuthError(t.verificationEmailError);
          setVerificationRetry(true);
        }
      }
    } catch {
      setAuthError(t.signUpError);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignIn() {
    if (!email.trim() || !password || authBusy) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) setAuthError(t.authError);
      else setPassword("");
    } catch {
      setAuthError(t.authError);
    } finally {
      setAuthBusy(false);
    }
  }


  async function loadProfile() {
    if (profileBusy) return;
    setProfileBusy(true);
    setProfileMessage("");
    try {
      const value = await getMyProfile();
      setProfile(value);
      setDisplayName(value.displayName);
      setAvatarReference(value.avatarReference ?? "");
      setBio(value.bio);
      setWebsite(value.website);
    } catch {
      setProfileMessage(t.profileError);
    } finally {
      setProfileBusy(false);
    }
  }

  async function chooseProfilePhoto() {
    if (profileBusy) return;
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setProfileMessage(t.imagePermission);
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.75,
        base64: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const mimeType = (asset.mimeType || "image/jpeg").toLowerCase();
      const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!asset.base64 || !supportedTypes.includes(mimeType) || asset.base64.length > 4_000_000) {
        setProfileMessage(t.imageInvalid);
        return;
      }
      setAvatarReference(`data:${mimeType};base64,${asset.base64}`);
      setProfileMessage("");
    } catch {
      setProfileMessage(t.imageInvalid);
    }
  }

  async function saveProfile() {
    if (profileBusy || !profile) return;
    setProfileBusy(true);
    setProfileMessage("");
    try {
      await updateMyProfile({
        displayName: displayName.trim(),
        avatarReference: avatarReference.trim() || null,
        bio: bio.trim(),
        website: website.trim(),
        socialLinks: profile.socialLinks ?? {},
      });
      setProfile({ ...profile, displayName: displayName.trim(), avatarReference: avatarReference.trim() || null, bio: bio.trim(), website: website.trim() });
      setProfileMessage(t.profileSaved);
    } catch {
      setProfileMessage(t.profileError);
    } finally {
      setProfileBusy(false);
    }
  }

  useEffect(() => {
    if (session?.user && !profile && !profileBusy) void loadProfile();
    if (!session?.user) { setProfile(null); setProfileMessage(""); }
  }, [session?.user?.id]);

  async function handleEnablePushNotifications() {
    if (pushBusy || pushToken) return;
    setPushBusy(true);
    setPushMessage("");
    try {
      const token = await enablePushNotifications();
      setPushToken(token);
      setPushMessage(t.notificationsEnabled);
    } catch {
      setPushMessage(t.notificationsError);
    } finally {
      setPushBusy(false);
    }
  }

  async function handleSignOut() {
    setPushBusy(true);
    try {
      if (pushToken) await disablePushNotifications(pushToken);
    } catch {
      // Sign-out must remain possible even if device-token cleanup is unavailable.
    } finally {
      setPushToken("");
      setActiveTab("home");
      await authClient.signOut();
      setPushBusy(false);
    }
  }

  async function loadCatalogue() {
    setCatalogueLoading(true);
    setCatalogueError("");
    try {
      const result = await getOfficialStoreProducts(country);
      setProducts(result);
    } catch (error) {
      setCatalogueError(error instanceof WaslaApiError && error.message === "INVALID_COUNTRY" ? t.country : t.error);
      setProducts([]);
    } finally {
      setCatalogueLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.page}>
        <View style={[styles.header, rtl && styles.rowRtl]}>
          <View style={[styles.brand, rtl && styles.rowRtl]}>
            <View style={styles.logo}><Text style={styles.logoText}>W</Text></View>
            <View>
              <Text style={styles.brandName}>WASLA</Text>
              <Text style={styles.headerCaption}>GLOBAL COMMERCE</Text>
            </View>
          </View>
          <View style={[styles.headerActions, rtl && styles.rowRtl]}>
            {session?.user ? <Pressable accessibilityRole="button" accessibilityLabel={rtl ? "الإشعارات" : "Notifications"} onPress={() => setActiveTab("notifications")} style={styles.headerIconButton}>
              <Text style={styles.headerIcon}>◉</Text>
            </Pressable> : null}
            <Pressable accessibilityRole="button" accessibilityLabel={t.language} onPress={() => setLanguage(language === "ar" ? "en" : "ar")} style={styles.languageButton}>
              <Text style={styles.languageText}>{t.language}</Text>
            </Pressable>
          </View>
        </View>
        <ScrollView style={styles.contentScroll} contentContainerStyle={styles.contentPage} showsVerticalScrollIndicator={false}>

        {activeTab === "home" && <>
        <View style={[styles.hero, rtl && styles.alignEnd]}>
          <Text style={[styles.eyebrow, rtl && styles.textRight]}>{t.eyebrow}</Text>
          <Text style={[styles.title, rtl && styles.textRight]}>{t.title}</Text>
          <Text style={[styles.subtitle, rtl && styles.textRight]}>{t.subtitle}</Text>
          <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => { setActiveTab("shops"); void loadCatalogue(); }}>
            <Text style={styles.primaryButtonText}>{t.explore}</Text>
          </Pressable>
        </View>

        <View style={[styles.sectionHeader, rtl && styles.rowRtl]}>
          <Text style={[styles.sectionTitle, rtl && styles.textRight]}>{t.account}</Text>
          <View style={styles.goldLine} />
        </View>

        <View style={styles.grid}>
          {modules.map((item) => (
            <Pressable key={item.key} accessibilityRole="button" onPress={() => { if (item.key === "shops") setActiveTab("shops"); else if (session?.user) setActiveTab(item.key === "business" ? "business" : item.key === "trade" ? "trade" : "messages"); else setAuthError(rtl ? "سجّل الدخول للوصول إلى هذا القسم." : "Please sign in to access this section."); }} style={styles.moduleCard}>
              <Text style={styles.moduleIcon}>{item.icon}</Text>
              <Text style={[styles.moduleTitle, rtl && styles.textRight]}>{t[item.key]}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.authCard}>
          {session?.user ? (
            <>
              <Text style={[styles.catalogueTitle, rtl && styles.textRight]}>{t.signedIn}: {session.user.name}</Text>
              <Text style={[styles.catalogueTitle, rtl && styles.textRight]}>{t.profile}</Text>
              {profileBusy && !profile ? <ActivityIndicator color="#14283F" /> : null}
              {profile ? (
                <>
                  {avatarReference.startsWith("https://") || avatarReference.startsWith("data:image/") ? <Image source={{ uri: avatarReference }} style={styles.avatarPreview} /> : null}
                  <Text style={[styles.noteText, rtl && styles.textRight]}>{profile.email}</Text>
                  <TextInput value={displayName} onChangeText={setDisplayName} placeholder={t.displayName} style={[styles.countryInput, rtl && styles.textRight]} />
                  <Pressable accessibilityRole="button" onPress={() => void chooseProfilePhoto()} disabled={profileBusy} style={styles.catalogueButton}>
                    <Text style={styles.primaryButtonText}>{t.chooseAvatar}</Text>
                  </Pressable>
                  <TextInput value={avatarReference.startsWith("data:image/") ? "" : avatarReference} onChangeText={setAvatarReference} autoCapitalize="none" keyboardType="url" placeholder={t.avatar} style={styles.countryInput} />
                  {avatarReference ? <Pressable accessibilityRole="button" onPress={() => setAvatarReference("")} disabled={profileBusy}>
                    <Text style={[styles.noteText, rtl && styles.textRight]}>{t.removeAvatar}</Text>
                  </Pressable> : null}
                  <TextInput value={bio} onChangeText={setBio} multiline maxLength={500} placeholder={t.bio} style={[styles.countryInput, styles.multilineInput, rtl && styles.textRight]} />
                  <TextInput value={website} onChangeText={setWebsite} autoCapitalize="none" keyboardType="url" placeholder={t.website} style={styles.countryInput} />
                  <Pressable accessibilityRole="button" onPress={() => void saveProfile()} disabled={profileBusy} style={styles.catalogueButton}>
                    {profileBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{t.saveProfile}</Text>}
                  </Pressable>
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => void loadProfile()} disabled={profileBusy} style={styles.catalogueButton}>
                  {profileBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{t.loadProfile}</Text>}
                </Pressable>
              )}
              {!!profileMessage && <Text style={profileMessage === t.profileSaved ? styles.successText : styles.errorText}>{profileMessage}</Text>}
              <Pressable accessibilityRole="button" onPress={() => void handleEnablePushNotifications()} disabled={pushBusy || !!pushToken} style={styles.catalogueButton}>
                {pushBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{pushToken ? t.notificationsEnabled : t.enableNotifications}</Text>}
              </Pressable>
              {!!pushMessage && <Text style={pushToken ? styles.successText : styles.errorText}>{pushMessage}</Text>}
              <Pressable accessibilityRole="button" onPress={() => void handleSignOut()} disabled={pushBusy} style={styles.catalogueButton}>
                <Text style={styles.primaryButtonText}>{t.signOut}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={[styles.catalogueTitle, rtl && styles.textRight]}>{authMode === "signin" ? t.signIn : t.createAccount}</Text>
              {authMode === "signup" ? <>
                <TextInput value={registrationName} onChangeText={setRegistrationName} placeholder={t.fullName} style={[styles.countryInput, rtl && styles.textRight]} />
                <Text style={[styles.noteText, rtl && styles.textRight]}>{t.accountType}</Text>
                <View style={[styles.roleChoices, rtl && styles.rowRtl]}>
                  {(["buyer", "company", "supplier", "manufacturer", "trader", "brand"] as const).map(type => (
                    <Pressable key={type} onPress={() => setRegistrationType(type)} style={[styles.roleChoice, registrationType === type && styles.roleChoiceActive]}>
                      <Text style={[styles.roleChoiceText, registrationType === type && styles.roleChoiceTextActive]}>{t[type]}</Text>
                    </Pressable>
                  ))}
                </View>
              </> : null}
              <TextInput value={email} onChangeText={(value) => { setEmail(value); setVerificationRetry(false); }} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder={t.email} style={[styles.countryInput, rtl && styles.textRight]} />
              <TextInput value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder={t.password} style={[styles.countryInput, rtl && styles.textRight]} />
              <Pressable accessibilityRole="button" onPress={() => void (authMode === "signin" ? handleSignIn() : handleSignUp())} disabled={authBusy || sessionLoading} style={styles.catalogueButton}>
                {authBusy || sessionLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{authMode === "signin" ? t.signIn : t.createAccount}</Text>}
              </Pressable>
              {authMode === "signin" ? <Pressable accessibilityRole="button" onPress={() => void handlePasswordReset()} disabled={resetBusy || !email.trim()}>
                <Text style={[styles.noteText, rtl && styles.textRight]}>{resetBusy ? (rtl ? "جارٍ إرسال الرابط..." : "Sending reset link...") : t.forgotPassword}</Text>
              </Pressable> : null}
              <Pressable accessibilityRole="button" onPress={() => { setAuthMode(authMode === "signin" ? "signup" : "signin"); setAuthError(""); }}>
                <Text style={[styles.noteText, rtl && styles.textRight]}>{authMode === "signin" ? t.createAccount : t.haveAccount}</Text>
              </Pressable>
              {!!authError && <Text style={[authError === t.signUpSuccess || authError === t.resetEmailSent ? styles.successText : styles.errorText]}>{authError}</Text>}
              {verificationRetry ? <Pressable accessibilityRole="button" onPress={() => void handleResendVerification()} disabled={authBusy || !email.trim()}><Text style={[styles.noteText, rtl && styles.textRight]}>{authBusy ? (rtl ? "جارٍ الإرسال..." : "Sending...") : t.resendVerification}</Text></Pressable> : null}
            </>
          )}
        </View>

        </>}

        {activeTab === "shops" && <View style={styles.screenPanel}>
          <Text style={[styles.screenTitle, rtl && styles.textRight]}>{rtl ? "المتاجر والتسوق" : "Stores & shopping"}</Text>
          <Text style={[styles.screenSubtitle, rtl && styles.textRight]}>{rtl ? "اكتشف متاجر الأعضاء وتسوّق من المتجر الرسمي." : "Discover member stores and shop the official catalogue."}</Text>
          <MemberStorefront rtl={rtl} />
<View style={styles.catalogue}>
          <Text style={[styles.catalogueTitle, rtl && styles.textRight]}>{t.shops}</Text>
          <TextInput value={country} onChangeText={setCountry} autoCapitalize="characters" maxLength={2} placeholder={t.country} style={[styles.countryInput, rtl && styles.textRight]} />
          <Pressable accessibilityRole="button" onPress={() => void loadCatalogue()} disabled={catalogueLoading} style={styles.catalogueButton}>
            {catalogueLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{t.load}</Text>}
          </Pressable>
          {!!catalogueError && <Text style={styles.errorText}>{catalogueError}</Text>}
          {products.map(product => (
            <View key={product.id} style={styles.productCard}>
              <Text style={[styles.productTitle, rtl && styles.textRight]}>{rtl ? product.title_ar : product.title_en}</Text>
              <Text style={[styles.productPrice, rtl && styles.textRight]}>{t.price}: {product.price} {product.currency}</Text>
              <Text style={[styles.productStatus, rtl && styles.textRight]}>{product.availability_status === "available" ? t.available : t.limited}</Text>
            </View>
          ))}
          {!catalogueLoading && !catalogueError && products.length === 0 && <Text style={[styles.noteText, rtl && styles.textRight]}>{t.empty}</Text>}
        </View>
        </View>}
        {session?.user && <View style={[styles.screenPanel, activeTab !== "business" && styles.hiddenScreen]}>
          <Text style={[styles.screenTitle, rtl && styles.textRight]}>{rtl ? "الأعمال والموردون" : "Business & suppliers"}</Text>
          <BusinessHub rtl={rtl} />
        </View>}
        {session?.user && <View style={[styles.screenPanel, activeTab !== "trade" && styles.hiddenScreen]}>
          <Text style={[styles.screenTitle, rtl && styles.textRight]}>{rtl ? "التجارة والفرص" : "Trade opportunities"}</Text>
          <TradeCenter rtl={rtl} />
        </View>}
        {session?.user && <View style={[styles.screenPanel, activeTab !== "messages" && styles.hiddenScreen]}>
          <Text style={[styles.screenTitle, rtl && styles.textRight]}>{rtl ? "مركز الرسائل" : "Messages"}</Text>
          <MessagesCenter rtl={rtl} />
        </View>}
        {session?.user && <View style={[styles.screenPanel, activeTab !== "notifications" && styles.hiddenScreen]}>
          <Text style={[styles.screenTitle, rtl && styles.textRight]}>{rtl ? "الإشعارات" : "Notifications"}</Text>
          <NotificationsCenter rtl={rtl} />
        </View>}
        {session?.user && <View style={[styles.screenPanel, activeTab !== "ai" && styles.hiddenScreen]}>
          <Text style={[styles.screenTitle, rtl && styles.textRight]}>{rtl ? "مركز WASLA AI" : "WASLA AI workspace"}</Text>
          <AIWorkspace rtl={rtl} />
        </View>}
      </ScrollView>
        {session?.user && <View style={styles.bottomNav}>
          {([
            { key: "home", ar: "الرئيسية", en: "Home", icon: "⌂" },
            { key: "shops", ar: "المتاجر", en: "Shops", icon: "▦" },
            { key: "business", ar: "الأعمال", en: "Business", icon: "◈" },
            { key: "trade", ar: "التجارة", en: "Trade", icon: "⇄" },
            { key: "messages", ar: "الرسائل", en: "Messages", icon: "✉" },
            { key: "ai", ar: "الذكاء", en: "AI", icon: "✧" },
          ] as const).map(item => <Pressable key={item.key} accessibilityRole="button" accessibilityState={{ selected: activeTab === item.key }} onPress={() => setActiveTab(item.key)} style={[styles.navItem, activeTab === item.key && styles.navItemActive]}>
            <Text style={[styles.navIcon, activeTab === item.key && styles.navTextActive]}>{item.icon}</Text>
            <Text numberOfLines={1} style={[styles.navLabel, activeTab === item.key && styles.navTextActive]}>{rtl ? item.ar : item.en}</Text>
          </Pressable>)}
        </View>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7F4EC" },
  page: { flex: 1, paddingHorizontal: 20, paddingTop: 12 },
  contentScroll: { flex: 1 },
  contentPage: { flexGrow: 1, paddingBottom: 24 },
  header: { minHeight: 62, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: "#E9E3D8" },
  headerCaption: { color: "#9A7A45", fontSize: 8, fontWeight: "800", letterSpacing: 1.8, marginTop: 2 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerIconButton: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#EEE9DD", alignItems: "center", justifyContent: "center" },
  headerIcon: { color: "#14283F", fontSize: 20, fontWeight: "800" },
  screenPanel: { flex: 1, gap: 10, paddingTop: 20, paddingBottom: 24 },
  hiddenScreen: { display: "none" },
  screenTitle: { color: "#14283F", fontSize: 24, fontWeight: "900" },
  screenSubtitle: { color: "#66717C", fontSize: 13, lineHeight: 20, marginBottom: 8 },
  bottomNav: { flexDirection: "row", backgroundColor: "#FFFFFF", borderTopWidth: 1, borderTopColor: "#E9E3D8", paddingTop: 8, paddingBottom: 6, paddingHorizontal: 3, justifyContent: "space-around" },
  navItem: { flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", paddingVertical: 6, gap: 3, borderRadius: 12 },
  navItemActive: { backgroundColor: "#F1EBDD" },
  navIcon: { color: "#6E7780", fontSize: 18, fontWeight: "800" },
  navLabel: { color: "#6E7780", fontSize: 9, fontWeight: "700" },
  navTextActive: { color: "#14283F" },
  rowRtl: { flexDirection: "row-reverse" },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#14283F", alignItems: "center", justifyContent: "center" },
  logoText: { color: "#D8B56D", fontSize: 22, fontWeight: "800" },
  brandName: { color: "#14283F", fontSize: 19, fontWeight: "900", letterSpacing: 1.8 },
  languageButton: { borderWidth: 1, borderColor: "#D8D1C2", borderRadius: 20, paddingHorizontal: 13, paddingVertical: 8 },
  languageText: { color: "#14283F", fontSize: 13, fontWeight: "700" },
  hero: { marginTop: 42, alignItems: "flex-start" },
  alignEnd: { alignItems: "flex-end" },
  eyebrow: { color: "#A17B3D", fontSize: 12, fontWeight: "800", letterSpacing: 1.1 },
  title: { marginTop: 14, color: "#14283F", fontSize: 34, lineHeight: 43, fontWeight: "900", maxWidth: 340 },
  subtitle: { marginTop: 14, color: "#5E6873", fontSize: 16, lineHeight: 26, maxWidth: 360 },
  textRight: { textAlign: "right", writingDirection: "rtl" },
  primaryButton: { marginTop: 25, backgroundColor: "#14283F", paddingHorizontal: 22, paddingVertical: 15, borderRadius: 13 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  sectionHeader: { marginTop: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: "#14283F", fontSize: 18, fontWeight: "800" },
  goldLine: { width: 54, height: 3, borderRadius: 3, backgroundColor: "#C9A45D" },
  grid: { marginTop: 18, flexDirection: "row", flexWrap: "wrap", gap: 12 },
  moduleCard: { width: "48%", minHeight: 118, flexGrow: 1, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECE6D9", borderRadius: 16, padding: 16, justifyContent: "space-between" },
  moduleIcon: { color: "#B18A4A", fontSize: 25, fontWeight: "700" },
  moduleTitle: { color: "#14283F", fontSize: 15, fontWeight: "800" },
  authCard: { marginTop: 28, borderRadius: 16, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECE6D9", padding: 16, gap: 12 },
  catalogue: { marginTop: 20, borderRadius: 16, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECE6D9", padding: 16, gap: 12 },
  catalogueTitle: { color: "#14283F", fontSize: 19, fontWeight: "900" },
  avatarPreview: { width: 84, height: 84, borderRadius: 42, alignSelf: "center", backgroundColor: "#EEE9DD" },
  multilineInput: { minHeight: 92, textAlignVertical: "top" },
  successText: { color: "#18794E", fontSize: 13 },
  countryInput: { borderWidth: 1, borderColor: "#D8D1C2", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, color: "#14283F" },
  roleChoices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  roleChoice: { borderWidth: 1, borderColor: "#D8D1C2", borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  roleChoiceActive: { backgroundColor: "#14283F", borderColor: "#14283F" },
  roleChoiceText: { color: "#14283F", fontSize: 12, fontWeight: "700" },
  roleChoiceTextActive: { color: "#FFFFFF" },
  catalogueButton: { backgroundColor: "#14283F", padding: 14, borderRadius: 11, alignItems: "center" },
  productCard: { borderTopWidth: 1, borderTopColor: "#ECE6D9", paddingTop: 12, gap: 5 },
  productTitle: { color: "#14283F", fontSize: 15, fontWeight: "800" },
  productPrice: { color: "#5E6873", fontSize: 13 },
  productStatus: { color: "#A17B3D", fontSize: 12, fontWeight: "700" },
  errorText: { color: "#B42318", fontSize: 13 },
  note: { marginTop: 24, borderRadius: 14, backgroundColor: "#EEE9DD", padding: 15 },
  noteText: { color: "#626A72", fontSize: 12, lineHeight: 19 },
  footer: { marginTop: 28, textAlign: "center", color: "#899099", fontSize: 12 }
});
