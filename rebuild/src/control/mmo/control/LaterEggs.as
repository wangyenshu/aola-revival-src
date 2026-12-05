package mmo.control
{
   import flash.utils.getDefinitionByName;
   import mmo.interfaces.material.petegg.PetEgg;

   /**
    * REVIVAL. The 亚比蛋 of 守护者 that the January 2013 egg table (library/materialdata,
    * PetEggData) lacks, added to it at start as the February and August 2013 tables have them:
    * the eggs a win over 猪猪超人, 年兽, 极速威锋, 赤魔导士, 翡冷翠 and 猎空 brings (the server gives
    * them, battle.ts LATER_EGGS and BOSS_EGGS), named in the 亚比孵化器 and 物品 as the bosses'
    * eggs; and three of 星际寻宝's (November 2011), in no table that survives. And the eggs of the activities of September 2012 to February 2013 (修罗, 天空之神, 武神大陆
    * …), in no egg table that survives, named as their panels name them, after the boss each
    * grows into ("战胜即可获得波塞冬亚比蛋", "鲁曼的亚比蛋": RECONSTRUCTED rows). Not sold: the
    * 收费亚比蛋商品册 keeps its own list, the server its materials.
    */
   public class LaterEggs
   {
      private static const ROWS:Array = [
         [491, "年兽亚比蛋", 260],
         [631, "极速威锋亚比蛋", 200],
         [795, "赤魔导士亚比蛋", 240],
         [883, "猪猪超人亚比蛋", 240],
         [994, "翡冷翠亚比蛋", 240],
         [1696, "猎空亚比蛋", 400],
         // 时空隧道's exchange (spacetime/spacetimeexchange, April 2012: 16 时空碎片).
         [898, "小冰铠亚比蛋", 0],
         // 星际寻宝 (November 2011): 法拉帝's (“扁扁的亚比蛋”, 7k7k's guide of that week), 机甲勇士's, 野绿战魂's.
         [160, "扁扁亚比蛋", 0],
         [121, "机甲勇士亚比蛋", 0],
         [700, "野绿战魂亚比蛋", 0],
         // The activities' (sevenstar.ts, kingbosses.ts, fightking.ts, godbosses.ts, wnking.ts).
         [727, "凯撒亚比蛋", 0],
         [730, "修罗亚比蛋", 0],
         [793, "奇灵王亚比蛋", 0],
         [860, "关羽亚比蛋", 0],
         [929, "赵云亚比蛋", 0],
         [953, "张飞亚比蛋", 0],
         [974, "诸葛亮亚比蛋", 0],
         [1106, "吕布亚比蛋", 0],
         [1121, "狼王迪洛斯亚比蛋", 0],
         [1123, "夜王狄米特亚比蛋", 0],
         [1223, "刘备亚比蛋", 0],
         [1231, "鲁曼亚比蛋", 0],
         [1233, "拉诺斯亚比蛋", 0],
         [1249, "纳兹亚比蛋", 0],
         [1281, "施瓦辛格亚比蛋", 0],
         [1290, "塞娅亚比蛋", 0],
         [1335, "波塞冬亚比蛋", 0],
         [1346, "魔洛亚比蛋", 0],
         [1348, "赤翼魔龙王亚比蛋", 0],
         // 千年瑞兽 (新春, February 2013, ruishou.ts): "就可以获得千年瑞兽亚比蛋！"
         [1449, "千年瑞兽亚比蛋", 0],
         // 皮卡与小佐 (October 2013, pikazuo.ts): "获得皮卡亚比蛋", "获得小佐亚比蛋" (February 2013's panel).
         [1441, "皮卡亚比蛋", 0],
         [1439, "小佐亚比蛋", 0],
         // 星座之王——厉轰王 (September 2013, constellation.ts): "战胜获得厉轰王亚比蛋" (轰迪's egg).
         [1727, "厉轰王亚比蛋", 0],
         // 三国群英会—觉醒吧！卧龙诸葛 (October 2013, sanguo2.ts): its panel's 迷雾龙亚比蛋.
         [1782, "迷雾龙亚比蛋", 0],
         // 神龙重现 (August 2013, sevendragon.ts): "你已经召唤过七星神龙并获得了它的亚比蛋" (小神龙's egg, petegg/egg288 of 2012).
         [288, "七星神龙亚比蛋", 0],
         // 时空巨龙 (June 2014, spacetimedragon.ts): "战胜时空巨龙，即可获得【时空巨龙】亚比蛋" (时空龙's egg).
         [2143, "时空巨龙亚比蛋", 0],
         // 万王史诗 (2014, kingepic.ts): the twelve 圣王's eggs and the 万王之王's. The panel names none of them:
         // named after the 亚比 they hatch, the rule the 神龙使's 获得 message shows (below).
         [1870, "小冲亚比蛋", 0],
         [1923, "银亚比蛋", 0],
         [1973, "小豪亚比蛋", 0],
         [2014, "暮辰亚比蛋", 0],
         [2053, "阿跃亚比蛋", 0],
         [2100, "小狂亚比蛋", 0],
         [2138, "小白泽亚比蛋", 0],
         [2208, "金小龙亚比蛋", 0],
         [2247, "小雪暴亚比蛋", 0],
         [2281, "小斗龙亚比蛋", 0],
         [2310, "小天狐亚比蛋", 0],
         [2338, "小巨龙亚比蛋", 0],
         [1868, "圣麒亚比蛋", 0],
         // 战魂猛犸礼包 (October 2013, giftbags.ts): "战魂猛犸亚比蛋×1" (小猛犸's egg).
         [1513, "战魂猛犸亚比蛋", 0],
         // 创世星灵 (March 2014, createworld.ts): "帮创世神完成复生，即可获得创世神创世星灵亚比蛋！" (洪荒星灵's egg).
         [1998, "创世星灵亚比蛋", 0],
         // 风暴龙 (April 2014, stormdragon.ts): "通关可立刻获得  小风龙亚比蛋和风暴龙专属护靴".
         [2032, "小风龙亚比蛋", 0],
         // 神龙使领取 (November 2012, vipdragons.ts): the eleven 神龙使's eggs, named after the 亚比 they hatch, as
         // the panel's 获得 message names them (炎亚比蛋 for 红莲's).
         [776, "炎亚比蛋", 0],
         [805, "苍亚比蛋", 0],
         [850, "风亚比蛋", 0],
         [885, "云亚比蛋", 0],
         [920, "霜亚比蛋", 0],
         [965, "岩亚比蛋", 0],
         [1091, "斗亚比蛋", 0],
         [1140, "幻亚比蛋", 0],
         [1191, "零亚比蛋", 0],
         [1228, "雷亚比蛋", 0],
         [1270, "地亚比蛋", 0],
         // 天界十二宫's 天神 (zodiac.ts): 托尔's (thortrain's "雷神•托尔"), 苏恩克's (zodiacpanel's).
         [1363, "托尔亚比蛋", 0],
         [1813, "苏恩克亚比蛋", 0],
         // 麻吉号's bosses (majicorsair.ts) and 剑圣太白 (yaxi.ts): as their panels name them.
         [1556, "斑比亚比蛋", 0],
         [1559, "狂暴斑比亚比蛋", 0],
         [1560, "罗德亚比蛋", 0],
         [1572, "奥斯卡亚比蛋", 0],
         [1585, "桑吉亚比蛋", 0],
         [1614, "太白亚比蛋", 0],
         // The 守护者 奥弗 (October 2013) and 赫提 (December 2013): their lines' eggs, after the bosses.
         [1785, "奥弗亚比蛋", 0],
         [1851, "赫提亚比蛋", 0],
         // 六龙星系's (newheroking.ts): 新英雄王大赛's 甩甩, 疾风之试炼's 疾风终结者, 光石之阵's 达蒙.
         [1683, "甩甩亚比蛋", 0],
         [1704, "疾风终结者亚比蛋", 0],
         [1807, "达蒙亚比蛋", 0],
         // 幻象格杀者's (casekill.ts), as its panel names it.
         [1735, "幻象格杀者亚比蛋", 0],
         // 魔戒邪灵's (xieling.ts), as its panel names it (the egg of 魔戒幼灵, which grows into it).
         [1540, "魔戒邪灵亚比蛋", 0],
         // 莓子的机关大作战's (meizi.ts): the egg of 小莓, which grows into 莓子, as its panel names it.
         [2181, "莓子亚比蛋", 0],
         // 神兵浮岛's (godice.ts): 神兵小盾's and 小奇凌强战's, as their panels name them.
         [1644, "小盾亚比蛋", 0],
         [1661, "小奇凌亚比蛋", 0],
         // 时空要塞's (macross.ts): 裂空菲洛's, 乐酷乐酷's and 暗影匣's.
         [2026, "菲洛亚比蛋", 0],
         [2017, "乐酷乐酷亚比蛋", 0],
         [2040, "小暗夜亚比蛋", 0],
         [2016, "奇纳亚比蛋", 0],
         // 云空之国's (holyarea.ts): 盼达博士的心愿's (the egg of 盼达) and 斗士豪达's (of 豪达), as their panels name them.
         [2065, "盼达博士亚比蛋", 0],
         [2063, "斗士豪达亚比蛋", 0],
         // 盼达科技屋's (the egg of 阿兰), as its panel names it.
         [2068, "兰斯亚比蛋", 0],
         // 艾恩皇子的复国之路's (the egg of 艾小恩), as its panel names it.
         [2048, "艾恩亚比蛋", 0],
         // 天极宝藏洞's (the egg of 小卡加), as its 兑换 names it; 天极鲸's (of 小天鲸).
         [2077, "水魔将卡加亚比蛋", 0],
         [2075, "天极鲸亚比蛋", 0],
         // 荒之雪原大冒险's (of 云空小骑), as its 冰原石 name it.
         [2087, "云空战骑亚比蛋", 0],
         // 烈魄——剑魄之炼's (of 烈魄 itself), as its panel names it.
         [2085, "烈魄亚比蛋", 0],
         // 黑翼社's (blackwing.ts): 天怒挑战's, 天煞挑战's, 挑战瞳灵's and 挑战星皇's, as their panels name them.
         [1791, "天怒亚比蛋", 0],
         [1793, "天煞亚比蛋", 0],
         [1802, "瞳灵亚比蛋", 0],
         [1822, "星皇亚比蛋", 0],
         // 轰鸣道馆's (hongming.ts): 雷霆挑战's and 万钧挑战's ("战胜雷霆获得雷霆亚比蛋").
         [1829, "雷霆亚比蛋", 0],
         [1831, "万钧亚比蛋", 0],
         // 双生机甲's (twinmecha.ts): "兑换炽天亚比蛋" (the egg of 赤天).
         [1901, "炽天亚比蛋", 0],
         // 联盟挑战回归's (December 2013, leaguechallenge.ts), as its panels name them: 夜兰's (of 小兰), 啸天侠's
         // (of 啸天小子) and 帝刃's (of 小刃: "快速获得 帝刃亚比蛋", its 净化 "获得小刃亚比蛋").
         [1168, "夜兰亚比蛋", 0],
         [1529, "啸天侠亚比蛋", 0],
         [1679, "帝刃亚比蛋", 0],
         // 永夜三巨头's (February 2013, yongye.ts): "它们可以兑换三大将亚比蛋": 紫渊's (of 紫小渊), 红魔's (of 小红魔),
         // 绿焰's (of 小绿焰).
         [945, "紫渊亚比蛋", 0],
         [972, "红魔亚比蛋", 0],
         [1085, "绿焰亚比蛋", 0],
         // 光龙之子——圣·天伊's (January 2014, lightdragon.ts): "伊乐亚比蛋".
         [1884, "伊乐亚比蛋", 0],
         // 冰龙之子——冰罗皇's (December 2013, duoduoluo.ts): 多多罗's.
         [1872, "多多罗亚比蛋", 0],
         // 影龙之子——帝卡降临's (October 2013, kapite.ts): "就可以获得卡皮特亚比蛋！！".
         [1776, "卡皮特亚比蛋", 0],
         // 炎龙之子——炎·阳！'s (September 2013, yanyang.ts): "就能获得炎·阳亚比蛋".
         [1753, "炎·阳亚比蛋", 0],
         // 希望之神—奥天's (August 2013, aotian.ts): "战胜奥天就能获得它的亚比蛋噢！" (of 奥羽).
         [1715, "奥天亚比蛋", 0],
         // 炼狱战狮's (April 2013, lion.ts): 辛巴's, "战胜获得炼狱战狮亚比蛋！" (its panel).
         [1537, "炼狱战狮亚比蛋", 0],
         // 天启四皇's (August–September 2014, sihuang.ts), as their panels name them ("即可获得白皇亚比蛋").
         [2202, "白皇亚比蛋", 0],
         [2223, "龙皇亚比蛋", 0],
         [2258, "雀皇亚比蛋", 0],
         [2272, "玄皇亚比蛋", 0],
         // 小黑快跳's (June 2014, deepsea.ts): "每天都可以通过收集彩贝获得小黑亚比蛋".
         [2105, "小黑亚比蛋", 0],
         // 天极之岛's (May 2014): 圣域剑地's ("通过全部挑战能够获得修纳亚比蛋"), 圣域大乱斗's 兑换 (holymelee.ts).
         [2081, "修纳亚比蛋", 0],
         [2099, "君芒艾恩亚比蛋", 0],
         // 黑炎龙's (January 2013, blackdragon.ts): "击败黑炎龙，就能拿到它的亚比蛋！" (of 小黑龙).
         [1424, "黑炎龙亚比蛋", 0],
         // 四大灵兽's (fourbeasts.ts): "放入龙族宝玉就能召唤出青龙，获得青龙亚比蛋！"; 朱雀's, 白虎's and 玄武's alike.
         [214, "青龙亚比蛋", 0],
         [740, "朱雀亚比蛋", 0],
         [623, "白虎亚比蛋", 0],
         [387, "玄武亚比蛋", 0],
         // 灵兽宫主's (March 2013, lingshou.ts): "可以借助星币的力量获得苍穹圣龙亚比蛋" (of 苍穹圣龙 itself).
         [1479, "苍穹圣龙亚比蛋", 0],
         // 王者之塔's 兑换 (October 2013, kingtower.ts): "霜炎法神亚比蛋" (of 冰火小法, which grows into it).
         [1766, "霜炎法神亚比蛋", 0],
         // 潜能试炼场's 通关奖励 (October 2013, potentialfield.ts): "雷钢侠亚比蛋" and "疾影侠亚比蛋" (of 雷钢小子 and 疾影小子).
         [1525, "雷钢侠亚比蛋", 0],
         [1527, "疾影侠亚比蛋", 0],
         // 绝版狂欢's (July 2013, outofprintpet.ts): five of its six (小铃铛's is in the table), named after the 亚比
         // they hatch, as above (火云牛斗士's of 圈圈牛).
         [187, "小雪鹿亚比蛋", 0],
         [1174, "蓬蓬松鼠亚比蛋", 0],
         [1355, "飞飞龙亚比蛋", 0],
         [412, "圈圈牛亚比蛋", 0],
         [761, "哈根拳手亚比蛋", 0],
         // 勇者之路's 领主亚比蛋 (March 2014, wayofwarrior.ts): named after their 领主, as the table names 伊莎女王's (37);
         // 火云牛斗士's is 圈圈牛's above (RECONSTRUCTED rows).
         [336, "白京京亚比蛋", 0],
         [1635, "金甲战士亚比蛋", 0],
         [485, "尖钻虎王亚比蛋", 0],
         [1083, "战武巨神亚比蛋", 0],
         [666, "暗影夜蝠亚比蛋", 0]
      ];

      public static function install():void
      {
         var data:Object;
         try
         {
            data = Object(getDefinitionByName("mmo.materialdata.PetEggData")).data;
         }
         catch (e:Error)
         {
            return;
         }
         for each (var r:Array in ROWS)
         {
            if (data[String(r[0])] == null) data[String(r[0])] = new PetEgg(r[0], r[1], false, 0, false, 999, 0, r[2], true);
         }
      }
   }
}
