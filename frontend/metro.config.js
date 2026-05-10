const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

const { transformer, resolver } = config;

// Cấu hình Transformer để đọc SVG
config.transformer = {
  ...transformer,
  babelTransformerPath: require.resolve("react-native-svg-transformer"),
};

// Cấu hình Resolver: Loại bỏ svg khỏi assetExts và thêm vào sourceExts
config.resolver = {
  ...resolver,
  assetExts: resolver.assetExts.filter((ext) => ext !== "svg"),
  sourceExts: [...resolver.sourceExts, "svg"],
};

// Xuất ra cùng với cấu hình NativeWind v4 của Khôi
module.exports = withNativeWind(config, { input: "./global.css" });