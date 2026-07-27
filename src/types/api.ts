/** Shared API result wrappers matching ASP.NET OperationResult shapes (PascalCase). */

export interface OperationResult {
  RecordId?: number | null;
  Success: boolean;
  Message?: string | null;
  Errors?: string[] | null;
  ErrorCode?: string | null;
  OperationDate?: string;
}

export interface GenericOperationResult<T> extends OperationResult {
  Item?: T | null;
}

export interface PageModel {
  PageIndex: number;
  pageSize: number;
  RecordCount?: number;
  PageCount?: number;
}

export interface GenericComplexResult<TSearch, TItem> {
  sm: TSearch;
  ListItems: TItem[];
}

export interface AuthTokenResult {
  AccessToken?: string | null;
  RefreshToken?: string | null;
}

export interface LoginDto {
  UserName: string;
  Password: string;
}

export interface RegisterDto {
  FirstName: string;
  lastName: string;
  UserName: string;
  Password: string;
}

export interface RefreshTokenDto {
  RefreshToken: string;
}

export interface UserProfileDto {
  UserId: number;
  UserName: string;
  Firstname: string;
  Lastname: string;
  Roles: string[];
}

export interface UpdateMeModel {
  UserName: string;
  Firstname: string;
  Lastname: string;
  CurrentPassword: string;
  NewPassword: string;
}

export interface CreateRoleDto {
  RoleName: string;
  Description: string;
}

export interface UpdateRoleDto {
  RoleId: number;
  RoleName: string;
  Description: string;
}

export interface UserRoleDto {
  UserId: number;
  RoleId: number;
}

export interface CategoryAddModel {
  CategoryName: string;
  CategoryDescription: string;
  Slug: string;
  ParentId?: number | null;
}

export interface CategoryUpdateEntryDto {
  CategoryId: number;
  CategoryName: string;
  CategoryDescription: string;
  ParentId?: number | null;
  Slug: string;
}

export interface CategoryUpdateModel {
  CategoryId: number;
  CategoryName: string;
  CategoryDescription: string;
  ParentId?: number | null;
  LineAge?: string | null;
  Depth?: number | null;
  Slug: string;
}

export interface CategorySearchModel extends PageModel {
  ParentID?: number | null;
  SeachPhrase?: string | null;
}

export interface CategoryListItem {
  CategoryID: number;
  CategoryName: string;
  ProductCount?: number | null;
}

export interface CategoryFeatureModel {
  CategoryFeatureId: number;
  CategoryId: number;
  FeatureId: number;
}

export interface ProductAddModel {
  ProductName: string;
  ProductDescription: string;
  CategoryId: number;
  BasePrice: number;
  Introduction: string;
  AvailableProductCount: number;
}

export interface ProductUpdateModel {
  ProductId: number;
  CategoryId: number;
  ProductName: string;
  ProductDescription: string;
  BasePrice: number;
  Introduction: string;
  ExtraData: string;
  BodyExtraData: string;
  Slug: string;
  PageTitle: string;
  MetaTag: string;
  MetaDescription: string;
  AvailableProductCount: number;
}

export interface ProductSeoModel {
  ProductId: number;
  ExtraData: string;
  BodyExtraData: string;
  Slug: string;
  PageTitle: string;
  MetaTag: string;
  MetaDescription: string;
}

export interface ProductModel {
  ProductId: number;
  CategoryId: number;
  ProductName: string;
  ProductDescription: string;
  BasePrice: number;
  Introduction: string;
  ExtraData?: string | null;
  BodyExtraData?: string | null;
  Slug?: string | null;
  PageTitle?: string | null;
  MetaTag?: string | null;
  MetaDescription?: string | null;
  AvailableProductCount: number;
}

export interface ProductSearchModel extends PageModel {
  Phrase?: string | null;
  ParentId?: number | null;
  FromUnitePrice?: number | null;
  ToUnitePrice?: number | null;
  Level1CategoryId?: number | null;
  Level2CategoryId?: number | null;
  Level3CategoryId?: number | null;
}

/** Backend typo: ProducId / availbleCount */
export interface ProductListItem {
  ProducId: number;
  CategoryId: number;
  CategoryName: string;
  ProductName: string;
  ProductDescription: string;
  UnitePrice: number;
  availbleCount: number;
  SuplierName?: string | null;
}

export interface ProductFeaturesModel {
  ProductFeatureId: number;
  FeatureId: number;
  ProductId: number;
  FeatureName: string;
  Value?: string | null;
}

export interface SetProductFeatureModel {
  FeatureId: number;
  ProductId: number;
  FeaureValue: string;
}

export interface FeatureAddModel {
  FeatureName: string;
  FeatureDescription: string;
}

export interface FeatureModel {
  FeatureId: number;
  FeatureName: string;
  FeatureDescription: string;
}

export interface FeatureListItem {
  FeatureId: number;
  FeatureName: string;
  Description: string;
}

export interface FeatureSearchModel extends PageModel {
  SearchPhrase?: string | null;
}

export interface ProductMediaModel {
  ProductMediaId: number;
  ProductId: number;
  DisplayOrder: number;
  MediaTypeId: number;
  Url: string;
  fileSize: number;
  UploadingUserName?: string | null;
  IsConfirmed: boolean;
  ConfirmByUserName?: string | null;
  FileName?: string | null;
}

export interface BasketItemDto {
  ProductId: number;
  Quantity: number;
}

export interface BasketListItemDto {
  ProductId: number;
  ProductName: string;
  UnitPrice: number;
  Quantity: number;
  LineTotal: number;
  AvailableProductCount: number;
  ImageUrl?: string | null;
  IsAvailable: boolean;
}

export interface BasketSummeryDto {
  TotalPrice: number;
  totalProductQuantity: number;
}

export interface BasketResultDto {
  Summery: BasketSummeryDto;
  basketListItems: BasketListItemDto[];
}

export interface OrderDto {
  UserId?: number | null;
  CustomerName: string;
  Phone: string;
  Province: string;
  City: string;
  Street?: string | null;
  basketItem: BasketItemDto[];
}

export interface OrderResultDto {
  OrderId: number;
  UserId?: number | null;
  Status: string;
  OrderDate: string;
  Summery: BasketSummeryDto;
  Items: BasketListItemDto[];
}

export interface OrderListItemDto {
  OrderId: number;
  CustomerName: string;
  Status: string;
  OrderDate: string;
  TotalAmount: number;
}

export type AppRole = "admin" | "User";

export interface CartLine {
  productId: number;
  quantity: number;
  productName?: string;
  unitPrice?: number;
  imageUrl?: string | null;
  availableProductCount?: number;
}
