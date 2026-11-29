package mmo.control
{
   import flash.utils.getDefinitionByName;
   import mmo.interfaces.avatar.SkinPosInfo;
   import mmo.interfaces.avatar.skininfo.SkinInfoFactory;
   import mmo.interfaces.material.clothes.Clothes;
   import mmo.interfaces.material.clothes.ClothesParts;
   import mmo.interfaces.material.clothes.ClothesSideTypes;

   /**
    * LATER: clothes of the activities of 2014 that the January 2013 tables (library/materialdata:
    * ClothesData, ClothesPartsDatas) lack, added to them at start as the later tables have them (the
    * first nine numbers of a row, which the 2013 Clothes takes; the parts as they are, on the 2013
    * places): 天启四皇's 御天四皇 套装 (August 2014, sihuang.ts), 复活神武月's 纪念翅膀 (relivemoon.ts) and 圣域大乱斗's
    * 君芒艾恩 装扮 (May 2014, holymelee.ts).
    * Their pictures are the files of 2014 (skin/, skinicon/, skinview/ a00<id>). Its 纪念光环 (3421) is worn
    * on a place the 2013 avatar has none of (光效): not added. play.swf's PlayMain installs them before the
    * services start: ClothesService indexes the tables (parts, file names) when it is made.
    */
   public class LaterClothes
   {
      public static function install():void
      {
         var clothes:Object, parts:Object;
         try
         {
            clothes = Object(getDefinitionByName("mmo.materialdata.ClothesData")).data;
            parts = Object(getDefinitionByName("mmo.materialdata.ClothesPartsDatas")).data;
         }
         catch (e:Error)
         {
            return;
         }
         // 御天四皇之发
         if (clothes["3329"] == null) clothes["3329"] = new Clothes(3329,"御天四皇之发",false,0,false,1,0,0,2);
         if (parts["3329"] == null) parts["3329"] = [[new ClothesParts("a0033290",SkinPosInfo.TOU_FA__QIAN),new ClothesParts("a0033291",SkinPosInfo.TOU_FA__HOU)],"a003329","御天四皇套装发型"];
         // 御天四皇之眸
         if (clothes["3330"] == null) clothes["3330"] = new Clothes(3330,"御天四皇之眸",false,0,false,1,0,0,2);
         if (parts["3330"] == null) parts["3330"] = [[new ClothesParts("a0033300",SkinPosInfo.YAN_JING__ZUI_BA,SkinInfoFactory.CLOTHES_STAND_MOVIE,ClothesSideTypes.TWO,"00000000000000000000000000000000000444400000004440000000000000000000000000000000000000000000000000000000000000")],"a003330","御天四皇套装眼妆"];
         // 御天四皇战甲
         if (clothes["3331"] == null) clothes["3331"] = new Clothes(3331,"御天四皇战甲",false,0,false,1,0,0,2);
         if (parts["3331"] == null) parts["3331"] = [[new ClothesParts("a0033310",SkinPosInfo.YI_FU__XIU_ZI_QIAN),new ClothesParts("a0033311",SkinPosInfo.YI_FU__QU_GAN),new ClothesParts("a0033312",SkinPosInfo.YI_FU__XIU_ZI_HOU),new ClothesParts("a0033313",SkinPosInfo.YI_FU__PI_FU)],"a003331","御天四皇套装上衣"];
         // 御天四皇战靴
         if (clothes["3332"] == null) clothes["3332"] = new Clothes(3332,"御天四皇战靴",false,0,false,1,0,0,2);
         if (parts["3332"] == null) parts["3332"] = [[new ClothesParts("a0033320",SkinPosInfo.XIE__QIAN)],"a003332","御天四皇套装靴子"];
         // 御天四皇裂刃
         if (clothes["3333"] == null) clothes["3333"] = new Clothes(3333,"御天四皇裂刃",false,0,false,1,0,0,2);
         if (parts["3333"] == null) parts["3333"] = [[new ClothesParts("a0033330",SkinPosInfo.SHOU_CHI_WU_YOU_QIAN),new ClothesParts("a0033331",SkinPosInfo.SHOU_CHI_WU_YOU_HOU)],"a003333","御天四皇套装武器"];
         // 御天四皇飞翼
         if (clothes["3334"] == null) clothes["3334"] = new Clothes(3334,"御天四皇飞翼",false,0,false,1,0,0,2);
         if (parts["3334"] == null) parts["3334"] = [[new ClothesParts("a0033340",SkinPosInfo.BEI_BU__QIAN),new ClothesParts("a0033341",SkinPosInfo.BEI_BU__HOU)],"a003334","御天四皇套装翅膀"];
         // 圣域大乱斗's 兑换 (May 2014; holymelee.ts): 君芒艾恩's 披风, 装饰 (光之迷阵) and 虎魂.
         if (clothes["3155"] == null) clothes["3155"] = new Clothes(3155,"艾恩披风",false,10,true,1,0,0,0);
         if (parts["3155"] == null) parts["3155"] = [[new ClothesParts("a0031550",SkinPosInfo.JING_BU_GUA_SHI),new ClothesParts("a0031551",SkinPosInfo.JING_BU_GUA_SHI_HOU)],"a003155","君芒艾恩的披风"];
         if (clothes["3156"] == null) clothes["3156"] = new Clothes(3156,"光之迷阵",false,10,true,1,0,0,0);
         if (parts["3156"] == null) parts["3156"] = [[new ClothesParts("a0031560",SkinPosInfo.SHOU_BU__QIAN),new ClothesParts("a0031561",SkinPosInfo.SHOU_BU__HOU)],"a003156","君芒艾恩的装饰"];
         if (clothes["3158"] == null) clothes["3158"] = new Clothes(3158,"光之虎魂",false,10,true,1,0,0,0);
         if (parts["3158"] == null) parts["3158"] = [[new ClothesParts("a0031580",SkinPosInfo.BEI_BU__QIAN),new ClothesParts("a0031581",SkinPosInfo.BEI_BU__HOU)],"a003158","君芒艾恩的虎魂，可飞行"];
         // 神武复活纪念翅膀
         if (clothes["3420"] == null) clothes["3420"] = new Clothes(3420,"神武复活纪念翅膀",false,0,false,1,0,0,0);
         if (parts["3420"] == null) parts["3420"] = [[new ClothesParts("a0034200",SkinPosInfo.BEI_BU__QIAN),new ClothesParts("a0034201",SkinPosInfo.BEI_BU__HOU)],"a003420","“复活神武月”活动纪念翅膀，可飞行"];
      }
   }
}
