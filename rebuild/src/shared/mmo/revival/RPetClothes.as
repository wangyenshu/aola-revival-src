package mmo.revival
{
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.avatar.SkinInfo;
   import mmo.interfaces.avatar.SkinPosInfo;
   import mmo.interfaces.avatar.skininfo.SkinInfoFactory;
   import mmo.interfaces.material.clothes.Clothes;
   import mmo.interfaces.material.clothes.ClothesParts;
   import mmo.interfaces.material.clothes.ClothesSideTypes;
   import mmo.interfaces.material.clothes.IClothesService;
   import mmo.interfaces.pet.data.PetClothesMap;
   import mmo.petfollow.PetClothesExtra;

   /**
    * REVIVAL. A 亚比's scene "clothes": the 2013 PetClothesMap's, else its later ones
    * (PetClothesExtra, rebuild/gen/petfollow), added to the 2013 clothes service once; 0: none.
    * For the 亚比 following the player (petfollow) and the 守护者 standing dressed as their 亚比
    * (dailyactivity): modules built with rebuild/gen/petfollow.
    */
   public class RPetClothes
   {
      public static function of(race:int):int
      {
         var clothes:int = PetClothesMap.getClothesId(race);
         return clothes != 0 ? clothes : later(race);
      }

      public static function later(race:int):int
      {
         var row:Array = null;
         for each (var r:Array in PetClothesExtra.ROWS) if (int(r[0]) == race) { row = r; break; }
         if (row == null) return 0;
         var id:int = int(row[1]);
         try
         {
            var svc:IClothesService = ServiceContainer.getService("ClothesService") as IClothesService;
            if (svc == null) return 0;
            if (svc.getClothesDataById(id) != null) return id;
            var c:Clothes = new Clothes(id, String(row[2]), false, 0, false, 1, 0, 0);
            var part:ClothesParts = new ClothesParts(String(row[3]), int(SkinPosInfo[row[4]]), SkinInfoFactory[row[5]] as SkinInfo, int(ClothesSideTypes[row[6]]), String(row[7]));
            c.parts = [part];
            c.fileName = String(row[8]);
            svc.getClothesDatas()[id] = c;
            return id;
         }
         catch (e:Error) { RLog.error("clothes " + id + " of 亚比 " + race, e); }
         return 0;
      }
   }
}
