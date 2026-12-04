package mmo.control
{
   import flash.utils.getDefinitionByName;
   import mmo.interfaces.avatar.SkinPosInfo;
   import mmo.interfaces.avatar.skininfo.SkinInfoFactory;
   import mmo.interfaces.material.clothes.Clothes;
   import mmo.interfaces.material.clothes.ClothesParts;
   import mmo.interfaces.material.clothes.ClothesSideTypes;
   import mmo.interfaces.material.clothes.ClothesSuit;

   /**
    * LATER: clothes of the activities of 2014 that the January 2013 tables (library/materialdata:
    * ClothesData, ClothesPartsDatas) lack, added to them at start as the later tables have them (the
    * first nine numbers of a row, which the 2013 Clothes takes; the parts as they are, on the 2013
    * places): 天启四皇's 御天四皇 套装 (August 2014, sihuang.ts), 复活神武月's 纪念翅膀 (relivemoon.ts), 光翼联盟's two 长袍 (alliance.ts) and 圣域大乱斗's
    * 君芒艾恩 装扮 (May 2014, holymelee.ts), and 生肖乐园's four 生肖 suits of March – June 2013 with their
    * ClothesSuit rows (zodiacpark.ts).
    * Their pictures are the files of 2014 (skin/, skinicon/, skinview/ a00<id>). Its 纪念光环 (3421) is worn
    * on a place the 2013 avatar has none of (光效): not added. play.swf's PlayMain installs them before the
    * services start: ClothesService indexes the tables (parts, file names) when it is made.
    */
   public class LaterClothes
   {
      public static function install():void
      {
         var clothes:Object, parts:Object, suits:Object;
         try
         {
            clothes = Object(getDefinitionByName("mmo.materialdata.ClothesData")).data;
            parts = Object(getDefinitionByName("mmo.materialdata.ClothesPartsDatas")).data;
         }
         catch (e:Error)
         {
            return;
         }
         try { suits = Object(getDefinitionByName("mmo.materialdata.ClothesData")).suit; } catch (e2:Error) {}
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
         // 光翼联盟's 兑奖 (December 2013 – January 2014, alliance.ts): the two 公会's 长袍.
         if (clothes["2775"] == null) clothes["2775"] = new Clothes(2775,"训练师月白长袍",false,200,true,1,0,0,0);
         if (parts["2775"] == null) parts["2775"] = [[new ClothesParts("a0027750",SkinPosInfo.JING_BU_GUA_SHI),new ClothesParts("a0027751",SkinPosInfo.JING_BU_GUA_SHI_HOU)],"a002775","光翼联盟活动中兑换获得"];
         if (clothes["2811"] == null) clothes["2811"] = new Clothes(2811,"炼金师长袍",false,0,false,1,0,0,0);
         if (parts["2811"] == null) parts["2811"] = [[new ClothesParts("a0028110",SkinPosInfo.JING_BU_GUA_SHI),new ClothesParts("a0028111",SkinPosInfo.JING_BU_GUA_SHI_HOU)],"a002811","炼金师专属长袍，在光翼联盟中可兑换获得。"];
         // 生肖乐园 (2012–13, zodiacpark.ts): the 生肖 suits of March – June 2013, after the January and February
         // tables (飞鼠侠 339, 帅气牛仔 347, 泰格 352, 兔兔精灵 360), as the later tables have them; their 星币 prices
         // (the later rows' are 0): 泰格's and 兔兔精灵's the later rows' tenth number, the others the era 生肖
         // suits' by kind (RECONSTRUCTED). Their trousers are worn on KU_ZI, as the era 生肖 suits' (the later WA_ZI
         // is not a place of the 2013 avatar).
         if (clothes["2148"] == null) clothes["2148"] = new Clothes(2148,"侠义之发",false,0,false,1,0,13,2);
         if (parts["2148"] == null) parts["2148"] = [[new ClothesParts("a0021480",SkinPosInfo.TOU_FA__QIAN),new ClothesParts("a0021481",SkinPosInfo.TOU_FA__HOU)],"a002148","飞鼠侠套装的发型。"];
         if (clothes["2149"] == null) clothes["2149"] = new Clothes(2149,"侠义脸妆",false,0,false,1,0,5,2);
         if (parts["2149"] == null) parts["2149"] = [[new ClothesParts("a0021490",SkinPosInfo.YAN_JING__ZUI_BA,SkinInfoFactory.CLOTHES_STAND_MOVIE,ClothesSideTypes.TWO,"00000000000000000000000000000000000444400000004440000000000000000000000000000000000000000000000000000000000000")],"a002149","飞鼠侠套装的脸妆。"];
         if (clothes["2150"] == null) clothes["2150"] = new Clothes(2150,"飞侠侠士装",false,0,false,1,0,29,2);
         if (parts["2150"] == null) parts["2150"] = [[new ClothesParts("a0021500",SkinPosInfo.YI_FU__XIU_ZI_QIAN),new ClothesParts("a0021501",SkinPosInfo.YI_FU__QU_GAN),new ClothesParts("a0021502",SkinPosInfo.YI_FU__XIU_ZI_HOU),new ClothesParts("a0021503",SkinPosInfo.YI_FU__PI_FU)],"a002150","飞鼠侠套装的上衣。"];
         if (clothes["2151"] == null) clothes["2151"] = new Clothes(2151,"侠义之裤",false,0,false,1,0,5,2);
         if (parts["2151"] == null) parts["2151"] = [[new ClothesParts("a0021510",SkinPosInfo.KU_ZI)],"a002151","飞鼠侠套装的裤子。"];
         if (clothes["2152"] == null) clothes["2152"] = new Clothes(2152,"侠士木屐",false,0,false,1,0,13,2);
         if (parts["2152"] == null) parts["2152"] = [[new ClothesParts("a0021520",SkinPosInfo.XIE__QIAN)],"a002152","飞侠鼠套装的木屐。"];
         if (suits != null && suits["339"] == null) suits["339"] = new ClothesSuit(339,"飞鼠侠套装",[2148,2149,2150,2151,2152]);
         if (clothes["2211"] == null) clothes["2211"] = new Clothes(2211,"黄金斗牛帽",false,0,false,1,0,14,2);
         if (parts["2211"] == null) parts["2211"] = [[new ClothesParts("a0022110",SkinPosInfo.TOU_SHI__QIAN),new ClothesParts("a0022111",SkinPosInfo.TOU_SHI__HOU)],"a002211","帅气牛仔套装的帽子。"];
         if (clothes["2212"] == null) clothes["2212"] = new Clothes(2212,"牛仔短发",false,0,false,1,0,13,0);
         if (parts["2212"] == null) parts["2212"] = [[new ClothesParts("a0022120",SkinPosInfo.TOU_FA__QIAN),new ClothesParts("a0022121",SkinPosInfo.TOU_FA__HOU)],"a002212","帅气牛仔套装的发型。"];
         if (clothes["2213"] == null) clothes["2213"] = new Clothes(2213,"斗牛皮甲",false,0,false,1,0,29,2);
         if (parts["2213"] == null) parts["2213"] = [[new ClothesParts("a0022130",SkinPosInfo.YI_FU__XIU_ZI_QIAN),new ClothesParts("a0022131",SkinPosInfo.YI_FU__QU_GAN),new ClothesParts("a0022132",SkinPosInfo.YI_FU__XIU_ZI_HOU),new ClothesParts("a0022133",SkinPosInfo.YI_FU__PI_FU)],"a002213","帅气牛仔套装的皮甲。"];
         if (clothes["2214"] == null) clothes["2214"] = new Clothes(2214,"斗牛裤",false,0,false,1,0,5,2);
         if (parts["2214"] == null) parts["2214"] = [[new ClothesParts("a0022140",SkinPosInfo.KU_ZI)],"a002214","帅气牛仔套装的裤子。"];
         if (clothes["2215"] == null) clothes["2215"] = new Clothes(2215,"黄金斗牛靴",false,0,false,1,0,13,2);
         if (parts["2215"] == null) parts["2215"] = [[new ClothesParts("a0022150",SkinPosInfo.XIE__QIAN)],"a002215","帅气牛仔套装的靴子。"];
         if (clothes["2216"] == null) clothes["2216"] = new Clothes(2216,"黄金左轮枪",false,0,false,1,0,29,2);
         if (parts["2216"] == null) parts["2216"] = [[new ClothesParts("a0022160",SkinPosInfo.SHOU_CHI_WU_YOU_QIAN),new ClothesParts("a0022161",SkinPosInfo.SHOU_CHI_WU_YOU_HOU)],"a002216","帅气牛仔套装的枪。"];
         if (clothes["2217"] == null) clothes["2217"] = new Clothes(2217,"幽灵小牛仔",false,0,false,1,0,29,2);
         if (parts["2217"] == null) parts["2217"] = [[new ClothesParts("a0022170",SkinPosInfo.SHOU_CHI_WU_ZUO_QIAN),new ClothesParts("a0022171",SkinPosInfo.SHOU_CHI_WU_ZUO_HOU)],"a002217","帅气牛仔套装的饰品。"];
         if (suits != null && suits["347"] == null) suits["347"] = new ClothesSuit(347,"帅气牛仔套装",[2211,2212,2213,2214,2215,2216,2217]);
         if (clothes["2360"] == null) clothes["2360"] = new Clothes(2360,"泰格炫发",false,0,false,1,0,13,2);
         if (parts["2360"] == null) parts["2360"] = [[new ClothesParts("a0023600",SkinPosInfo.TOU_FA__QIAN),new ClothesParts("a0023601",SkinPosInfo.TOU_FA__HOU)],"a002360","泰格虎套装的发型。"];
         if (clothes["2361"] == null) clothes["2361"] = new Clothes(2361,"虎虎生威",false,0,false,1,0,5,2);
         if (parts["2361"] == null) parts["2361"] = [[new ClothesParts("a0023610",SkinPosInfo.YAN_JING__ZUI_BA,SkinInfoFactory.CLOTHES_STAND_MOVIE,ClothesSideTypes.TWO,"00000000000000000000000000000000000444400000004440000000000000000000000000000000000000000000000000000000000000")],"a002361","泰格虎套装的脸妆。"];
         if (clothes["2362"] == null) clothes["2362"] = new Clothes(2362,"虎啸战甲",false,0,false,1,0,27,2);
         if (parts["2362"] == null) parts["2362"] = [[new ClothesParts("a0023620",SkinPosInfo.YI_FU__XIU_ZI_QIAN),new ClothesParts("a0023621",SkinPosInfo.YI_FU__QU_GAN),new ClothesParts("a0023622",SkinPosInfo.YI_FU__XIU_ZI_HOU),new ClothesParts("a0023623",SkinPosInfo.YI_FU__PI_FU)],"a002362","泰格虎套装的战甲。"];
         if (clothes["2363"] == null) clothes["2363"] = new Clothes(2363,"虎纹裤",false,0,false,1,0,5,2);
         if (parts["2363"] == null) parts["2363"] = [[new ClothesParts("a0023630",SkinPosInfo.KU_ZI)],"a002363","泰格虎套装的裤子。"];
         if (clothes["2364"] == null) clothes["2364"] = new Clothes(2364,"虎啸战靴",false,0,false,1,0,13,2);
         if (parts["2364"] == null) parts["2364"] = [[new ClothesParts("a0023640",SkinPosInfo.XIE__QIAN)],"a002364","泰格虎套装的靴子。"];
         if (clothes["2365"] == null) clothes["2365"] = new Clothes(2365,"虎啸火刃",false,0,false,1,0,27,2);
         if (parts["2365"] == null) parts["2365"] = [[new ClothesParts("a0023650",SkinPosInfo.SHOU_CHI_WU_YOU_QIAN),new ClothesParts("a0023651",SkinPosInfo.SHOU_CHI_WU_YOU_HOU)],"a002365","泰格虎套装的武器。"];
         if (suits != null && suits["352"] == null) suits["352"] = new ClothesSuit(352,"泰格套装",[2360,2361,2362,2363,2364,2365]);
         if (clothes["2391"] == null) clothes["2391"] = new Clothes(2391,"兔兔精灵耳",false,0,false,1,0,19,2);
         if (parts["2391"] == null) parts["2391"] = [[new ClothesParts("a0023910",SkinPosInfo.TOU_SHI__QIAN),new ClothesParts("a0023911",SkinPosInfo.TOU_SHI__HOU)],"a002391","兔兔精灵套装的头饰。"];
         if (clothes["2392"] == null) clothes["2392"] = new Clothes(2392,"忽闪忽闪",false,0,false,1,0,5,2);
         if (parts["2392"] == null) parts["2392"] = [[new ClothesParts("a0023920",SkinPosInfo.YAN_JING__ZUI_BA,SkinInfoFactory.CLOTHES_STAND_MOVIE,ClothesSideTypes.TWO,"00000000000000000000000000000000000444400000004440000000000000000000000000000000000000000000000000000000000000")],"a002392","兔兔精灵套装的脸妆。"];
         if (clothes["2393"] == null) clothes["2393"] = new Clothes(2393,"兔兔精灵发",false,0,false,1,0,15,2);
         if (parts["2393"] == null) parts["2393"] = [[new ClothesParts("a0023930",SkinPosInfo.TOU_FA__QIAN),new ClothesParts("a0023931",SkinPosInfo.TOU_FA__HOU)],"a002393","兔兔精灵套装的发型。"];
         if (clothes["2394"] == null) clothes["2394"] = new Clothes(2394,"兔兔精灵裙",false,0,false,1,0,29,2);
         if (parts["2394"] == null) parts["2394"] = [[new ClothesParts("a0023940",SkinPosInfo.YI_FU__XIU_ZI_QIAN),new ClothesParts("a0023941",SkinPosInfo.YI_FU__QU_GAN),new ClothesParts("a0023942",SkinPosInfo.YI_FU__XIU_ZI_HOU),new ClothesParts("a0023943",SkinPosInfo.YI_FU__PI_FU)],"a002394","兔兔精灵套装的裙子。"];
         if (clothes["2395"] == null) clothes["2395"] = new Clothes(2395,"兔兔精灵鞋",false,0,false,1,0,13,2);
         if (parts["2395"] == null) parts["2395"] = [[new ClothesParts("a0023950",SkinPosInfo.XIE__QIAN)],"a002395","兔兔精灵套装的鞋子。"];
         if (clothes["2396"] == null) clothes["2396"] = new Clothes(2396,"兔兔精灵法杖",false,0,false,1,0,23,2);
         if (parts["2396"] == null) parts["2396"] = [[new ClothesParts("a0023960",SkinPosInfo.SHOU_CHI_WU_ZUO_QIAN),new ClothesParts("a0023961",SkinPosInfo.SHOU_CHI_WU_ZUO_HOU)],"a002396","兔兔精灵套装的饰品。"];
         if (clothes["2397"] == null) clothes["2397"] = new Clothes(2397,"兔兔精灵翼",false,0,false,1,0,75,2);
         if (parts["2397"] == null) parts["2397"] = [[new ClothesParts("a0023970",SkinPosInfo.BEI_BU__QIAN),new ClothesParts("a0023971",SkinPosInfo.BEI_BU__HOU)],"a002397","兔兔精灵套装的翅膀，可飞行"];
         if (suits != null && suits["360"] == null) suits["360"] = new ClothesSuit(360,"兔兔精灵套装",[2391,2392,2393,2394,2395,2396,2397]);
      }
   }
}
