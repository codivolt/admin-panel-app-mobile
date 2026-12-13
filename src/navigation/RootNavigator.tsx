import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import React from "react";

import type { RootStackParamList } from "./types";
import { useTheme } from "../context/ThemeContext";

import { CategoriesScreen } from "../screens/CategoriesScreen";
import { CategoryFormScreen } from "../screens/CategoryFormScreen";
import { CategoryAttributesScreen } from "../screens/CategoryAttributesScreen";
import { BrandsScreen } from "../screens/BrandsScreen";
import { BrandFormScreen } from "../screens/BrandFormScreen";
import { WarehousesScreen } from "../screens/WarehousesScreen";
import { StoresScreen } from "../screens/StoresScreen";
import { WarehouseFormScreen } from "../screens/WarehouseFormScreen";
import { WarehouseDetailScreen } from "../screens/WarehouseDetailScreen";
import { DashboardScreen } from "../screens/DashboardScreen";
import { DiscountsScreen } from "../screens/DiscountsScreen";
import { DiscountFormScreen } from "../screens/DiscountFormScreen";
import { DeliveryScreen } from "../screens/DeliveryScreen";
import { DeliveryFormScreen } from "../screens/DeliveryFormScreen";
import { PaymentAccountsScreen } from "../screens/PaymentAccountsScreen";
import { PaymentAccountFormScreen } from "../screens/PaymentAccountFormScreen";
import { ArticlesScreen } from "../screens/ArticlesScreen";
import { ArticleFormScreen } from "../screens/ArticleFormScreen";
import { NotificationsScreen } from "../screens/NotificationsScreen";
import { OrdersScreen } from "../screens/OrdersScreen";
import { OrderDetailsScreen } from "../screens/OrderDetailsScreen";
import { PosScreen } from "../screens/PosScreen";
import { ProductsScreen } from "../screens/ProductsScreen";
import { ProductFormScreen } from "../screens/ProductFormScreen";
import { UsersScreen } from "../screens/UsersScreen";
import { UserFormScreen } from "../screens/UserFormScreen";
import { UserDetailScreen } from "../screens/UserDetailScreen";
import { FeaturedProductsScreen } from "../screens/FeaturedProductsScreen";
import { ReferralScreen } from "../screens/ReferralScreen";
import { MoreScreen } from "../screens/MoreScreen";
import { CategoryWizardScreen } from "../screens/CategoryWizardScreen";
import { AuditLogsScreen } from "../screens/AuditLogsScreen";
import { PermissionsScreen } from "../screens/PermissionsScreen";
import { PermissionFormScreen } from "../screens/PermissionFormScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { colors } = useTheme();

  const screenOptions: NativeStackNavigationOptions = {
    headerShown: false,
    contentStyle: { backgroundColor: colors.bg },
    animation: "slide_from_right",
    animationDuration: 300,
  };

  return (
    <Stack.Navigator screenOptions={screenOptions} initialRouteName="Dashboard">
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="Categories" component={CategoriesScreen} />
      <Stack.Screen name="Brands" component={BrandsScreen} />
      <Stack.Screen name="Warehouses" component={WarehousesScreen} />
      <Stack.Screen name="Stores" component={StoresScreen} options={{ title: "مغازه‌ها" }} />
      <Stack.Screen name="WarehouseCreate" component={WarehouseFormScreen} options={{ title: "انبار جدید" }} />
      <Stack.Screen name="WarehouseEdit" component={WarehouseFormScreen} options={{ title: "ویرایش انبار" }} />
      <Stack.Screen name="WarehouseDetail" component={WarehouseDetailScreen} options={{ title: "جزئیات انبار" }} />
      <Stack.Screen name="Discounts" component={DiscountsScreen} />
      <Stack.Screen name="Delivery" component={DeliveryScreen} />
      <Stack.Screen name="Payments" component={PaymentAccountsScreen} />
      <Stack.Screen name="Orders" component={OrdersScreen} />
      <Stack.Screen name="Pos" component={PosScreen} options={{ title: "فروش حضوری" }} />
      <Stack.Screen name="Products" component={ProductsScreen} />
      <Stack.Screen name="Users" component={UsersScreen} />
      <Stack.Screen name="Articles" component={ArticlesScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="AuditLogs" component={AuditLogsScreen} />
      <Stack.Screen name="Permissions" component={PermissionsScreen} />
      <Stack.Screen name="FeaturedProducts" component={FeaturedProductsScreen} options={{ title: "محصولات ویژه" }} />
      <Stack.Screen name="Referral" component={ReferralScreen} options={{ title: "معرفی دوستان" }} />
      <Stack.Screen name="More" component={MoreScreen} options={{ title: "همه بخش‌ها" }} />
      <Stack.Screen name="CategoryWizard" component={CategoryWizardScreen} options={{ title: "ساخت مرحله‌ای دسته‌بندی" }} />
      <Stack.Screen name="PermissionCreate" component={PermissionFormScreen} options={{ title: "ویژگی مجاز جدید" }} />

      <Stack.Screen name="CategoryCreate" component={CategoryFormScreen} options={{ title: "دسته‌بندی جدید" }} />
      <Stack.Screen name="CategoryEdit" component={CategoryFormScreen} options={{ title: "ویرایش دسته‌بندی" }} />
      <Stack.Screen name="CategoryAttributes" component={CategoryAttributesScreen} options={{ title: "ویژگی‌ها" }} />
      <Stack.Screen name="BrandCreate" component={BrandFormScreen} options={{ title: "برند جدید" }} />
      <Stack.Screen name="BrandEdit" component={BrandFormScreen} options={{ title: "ویرایش برند" }} />
      <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} options={{ title: "جزئیات سفارش" }} />
      <Stack.Screen name="DiscountCreate" component={DiscountFormScreen} options={{ title: "کد تخفیف جدید" }} />
      <Stack.Screen name="DiscountEdit" component={DiscountFormScreen} options={{ title: "ویرایش کد تخفیف" }} />
      <Stack.Screen name="DeliveryCreate" component={DeliveryFormScreen} options={{ title: "روش ارسال جدید" }} />
      <Stack.Screen name="DeliveryEdit" component={DeliveryFormScreen} options={{ title: "ویرایش روش ارسال" }} />
      <Stack.Screen name="PaymentCreate" component={PaymentAccountFormScreen} options={{ title: "روش پرداخت جدید" }} />
      <Stack.Screen name="PaymentEdit" component={PaymentAccountFormScreen} options={{ title: "ویرایش روش پرداخت" }} />
      <Stack.Screen name="ArticleCreate" component={ArticleFormScreen} options={{ title: "مقالهٔ جدید" }} />
      <Stack.Screen name="ArticleEdit" component={ArticleFormScreen} options={{ title: "ویرایش مقاله" }} />
      <Stack.Screen name="UserCreate" component={UserFormScreen} options={{ title: "کاربر جدید" }} />
      <Stack.Screen name="UserEdit" component={UserFormScreen} options={{ title: "ویرایش کاربر" }} />
      <Stack.Screen name="UserDetail" component={UserDetailScreen} options={{ title: "جزئیات کاربر" }} />
      <Stack.Screen name="ProductCreate" component={ProductFormScreen} options={{ title: "محصول جدید" }} />
      <Stack.Screen name="ProductEdit" component={ProductFormScreen} options={{ title: "ویرایش محصول" }} />
    </Stack.Navigator>
  );
}
