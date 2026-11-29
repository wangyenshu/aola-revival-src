package mmo.common.utils.tips
{
   import flash.display.DisplayObjectContainer;
   import flash.display.InteractiveObject;
   import flash.utils.getDefinitionByName;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.IMaterialFactory;
   import mmo.interfaces.material.IMaterialService;

   /**
    * REVIVAL. The 2013 TipsManager for the later panels that also ask its addMaterialTips (the tips of
    * the 道具 a panel shows, by their names: 贝克多芬's of 2013, activity130627/beethoven/mainpanel);
    * their calls to TipsManager come here (rebuild/build/all.sh renames the class in them). The
    * other methods go to TipsManager; addMaterialTips names the panel's mTips_<type>_<id> pictures
    * (道具, 亚比蛋, 战术卡, 晶币) by the materialdata tables, other kinds (the zoo's animals and 饲料)
    * by their material services.
    */
   public class LaterTipsMgr
   {
      private static var one:LaterTipsMgr;

      public static function getInstance():LaterTipsMgr
      {
         if (one == null) one = new LaterTipsMgr();
         return one;
      }

      /** A tip without words is none: the 2013 TipsManager throws "tips message null" where a later panel
       *  passes one (天启四皇's TIPS has two words for its four pages: activity140808/tianqisihuang). */
      public function addTips(o:InteractiveObject, text:String, ...rest):void
      {
         if (text == null) return;
         TipsManager.getInstance().addTips.apply(null, [o, text].concat(rest));
      }

      public function removeTips(o:InteractiveObject):void
      {
         TipsManager.getInstance().removeTips(o);
      }

      public function replaceTips(o:InteractiveObject, text:String, ...rest):void
      {
         TipsManager.getInstance().removeTips(o);
         addTips.apply(null, [o, text].concat(rest));
      }

      public function addComplexTips(o:InteractiveObject, a:String, b:String, ...rest):*
      {
         return TipsManager.getInstance().addComplexTips.apply(null, [o, a, b].concat(rest));
      }

      public function addSpecialTips(o:InteractiveObject, data:Object, kind:int, ...rest):void
      {
         TipsManager.getInstance().addSpecialTips.apply(null, [o, data, kind].concat(rest));
      }

      public function addMaterialTips(o:DisplayObjectContainer, b:Boolean = false, ...rest):void
      {
         nameAll(o, 3);
      }

      private static const TABLES:Object = {"0": "ClothesData", "1": "FurnitureData", "2": "ItemData", "5": "PetEggData", "8": "PetCardData", "14": "PetCard2Data"};

      private function nameAll(o:DisplayObjectContainer, depth:int):void
      {
         if (o == null || depth < 0) return;
         for (var i:int = 0; i < o.numChildren; i++)
         {
            var c:InteractiveObject = o.getChildAt(i) as InteractiveObject;
            if (c == null) continue;
            var part:Array = c.name.split("_");
            if (part.length == 3 && part[0] == "mTips")
            {
               var text:String = materialName(String(part[1]), String(part[2]));
               if (text) TipsManager.getInstance().addTips(c, text);
            }
            else if (c is DisplayObjectContainer) nameAll(c as DisplayObjectContainer, depth - 1);
         }
      }

      private static function materialName(type:String, id:String):String
      {
         if (type == "100") return "晶币";
         if (type == "101") return "经验";
         if (TABLES[type] == null) return serviceName(int(type), int(id));
         try
         {
            var row:Object = Object(getDefinitionByName("mmo.materialdata." + TABLES[type])).data[id];
            return row != null ? String(row.name) : null;
         }
         catch (e:Error)
         {
         }
         return null;
      }

      private static function serviceName(type:int, id:int):String
      {
         try
         {
            var f:IMaterialFactory = ServiceContainer.getService(IMaterialFactory) as IMaterialFactory;
            var s:IMaterialService = f ? f.getService(type) : null;
            var m:Object = s ? s.getMaterialById(id) : null;
            return m != null && m.name ? String(m.name) : null;
         }
         catch (e:Error)
         {
         }
         return null;
      }
   }
}
