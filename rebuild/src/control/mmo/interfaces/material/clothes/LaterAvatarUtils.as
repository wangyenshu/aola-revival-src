package mmo.interfaces.material.clothes
{
   import mmo.interfaces.avatar.SkinPosInfo;

   /**
    * REVIVAL. The later AvatarInfoUtils for 光翼联盟's 个人信息 (alliance/alliancepanel renames AvatarInfoUtils to this):
    * its selectClothesExceptBeiJing (the 形象卡's parts but the background) on the 2013 class's selectClothesForGivenPart.
    */
   public class LaterAvatarUtils
   {
      public static function selectClothesExceptBeiJing(info:AvatarInfo):AvatarInfo
      {
         var parts:Array = SkinPosInfo.XIAN_SHI__XING_XIANG_KA.concat();
         var i:int = parts.indexOf(SkinPosInfo.BEI_JING);
         if (i != -1) parts.splice(i, 1);
         return AvatarInfoUtils.selectClothesForGivenPart(info, parts);
      }

      public static function selectClothesOnHead(info:AvatarInfo):AvatarInfo
      {
         return AvatarInfoUtils.selectClothesOnHead(info);
      }
   }
}
