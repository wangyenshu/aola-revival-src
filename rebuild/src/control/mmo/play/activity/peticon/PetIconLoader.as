package mmo.play.activity.peticon
{
   import flash.display.DisplayObjectContainer;
   import mmo.interfaces.pet.data.PetAssetsMap;
   import mmo.revival.RIcon;

   /**
    * REVIVAL. The later play.swf's PetIconLoader (lost): 亚比 pictures of a size (PetIconType) put into clips, one 亚比 each
    * (光翼联盟's 训练师订单 films: new PetIconLoader([mcPetView], PetIconType.LARGE).loadIcon([raceId])).
    */
   public class PetIconLoader
   {
      private var places:Array;
      private var type:int;

      public function PetIconLoader(places:Array, type:int)
      {
         this.places = places != null ? places : [];
         this.type = type;
      }

      public function loadIcon(races:Array):void
      {
         for (var i:int = 0; i < places.length && i < races.length; i++)
         {
            var c:DisplayObjectContainer = places[i] as DisplayObjectContainer;
            if (c == null) continue;
            while (c.numChildren > 0) c.removeChildAt(0);
            var view:int = int(races[i]);
            try
            {
               view = int(PetAssetsMap.getPetFlaId(int(races[i])));
            }
            catch (e:Error) {}
            c.addChild(RIcon.container(view, type, true));
         }
      }
   }
}
