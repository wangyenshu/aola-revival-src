package mmo.control
{
   import flash.utils.getDefinitionByName;
   import mmo.interfaces.material.furniture.Furniture;

   /**
    * LATER: furniture of the activities of 2014 that the January 2013 table (library/materialdata:
    * FurnitureData) lacks, added to it at start as the later table has them: 深海秘境's 手办 (June 2014,
    * deepsea.ts): 小黑快跳's 酷小黑手办 and 球球小黑奇妙冒险's 球球小黑手办. Their pictures are the files of
    * 2014 (furniture/b000739, b000740). Installed with LaterClothes, before the services start.
    */
   public class LaterFurniture
   {
      public static function install():void
      {
         var data:Object;
         try
         {
            data = Object(getDefinitionByName("mmo.materialdata.FurnitureData")).data;
         }
         catch (e:Error)
         {
            return;
         }
         if (data["739"] == null) data["739"] = new Furniture(739,"酷小黑手办",false,200,true,999,0,0,1,3,1,"酷小黑手办",0,0);
         if (data["740"] == null) data["740"] = new Furniture(740,"球球小黑手办",false,200,true,9999,0,0,1,3,1,"球球小黑手办",0,0);
      }
   }
}
