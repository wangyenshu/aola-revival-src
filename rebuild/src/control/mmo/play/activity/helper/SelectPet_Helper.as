package mmo.play.activity.helper
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import mmo.common.ProgressFullSprite;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.pet.data.IPetDataService;
   import mmo.interfaces.pet.data.PetBriefInfo;
   import mmo.interfaces.pet.ui.FilterParam;
   import mmo.interfaces.pet.ui.IPetUIService;
   import mmo.interfaces.pet.ui.PetUIServiceEvent;

   /**
    * REVIVAL. The later play.swf's SelectPet_Helper: a 亚比 of the bag chosen for an activity (艾恩's
    * 进化), on the rebuilt PetUIService's choice panel (the later common panel's 仓库 is not here):
    * the 亚比 the filter takes are those that may be chosen.
    */
   public class SelectPet_Helper
   {
      private static function choose(may:Array, title:DisplayObject, then:Function, cancel:Function = null):void
      {
         ProgressFullSprite.show();
         ServiceContainer.tryGetService(IPetUIService, function(svc:IPetUIService, o:Object = null):void
         {
            ProgressFullSprite.close();
            var onSelect:Function = function(e:PetUIServiceEvent):void
            {
               off();
               var p:PetBriefInfo = e.params.pbi as PetBriefInfo;
               if (p == null && e.params.pbiAry) p = e.params.pbiAry[0] as PetBriefInfo;
               if (p != null) then(p);
            };
            var onCancel:Function = function(e:PetUIServiceEvent):void
            {
               off();
               if (cancel != null) cancel.apply();
            };
            var off:Function = function():void
            {
               svc.removeEventListener(PetUIServiceEvent.SELECTPANEL_OK, onSelect);
               svc.removeEventListener(PetUIServiceEvent.SELECTPANEL_CLOSE, onCancel);
            };
            svc.addEventListener(PetUIServiceEvent.SELECTPANEL_OK, onSelect);
            svc.addEventListener(PetUIServiceEvent.SELECTPANEL_CLOSE, onCancel);
            Object(svc).showPackagePetSelectPanel(title, may);
         });
      }

      /** The ids of the bag's 亚比 a FilterParam takes (null: all). */
      private static function allowed(fp:FilterParam):Array
      {
         if (fp == null || fp.filter == null) return null;
         var ids:Array = [];
         var data:IPetDataService = ServiceContainer.getService(IPetDataService) as IPetDataService;
         for each (var p:PetBriefInfo in data.getMyPets()) if (fp.filter.apply([p])) ids.push(p.id);
         return ids;
      }

      public static function selectPet(filterArr:Array, afterSelectPet:Function, title:DisplayObject = null):void
      {
         choose(filterArr, title, function(p:PetBriefInfo):void { afterSelectPet.apply(null, [p.id]); });
      }

      public static function selectPetForPetInfo(filterArr:Array, afterSelectPet:Function, title:DisplayObject = null):void
      {
         choose(filterArr, title, function(p:PetBriefInfo):void { afterSelectPet.apply(null, [p]); });
      }

      public static function showSelectPetPanelWithStore(fp:FilterParam, afterSelectPet:Function, panel:DisplayObjectContainer = null, titleView:DisplayObject = null, afterCancelSelect:Function = null):void
      {
         choose(allowed(fp), titleView, function(p:PetBriefInfo):void { afterSelectPet(p); }, afterCancelSelect);
      }

      public static function showSelectPetPanelNoUseStore(fp:FilterParam, afterSelectPet:Function, panel:DisplayObjectContainer = null, titleView:DisplayObject = null, afterCancelSelect:Function = null):void
      {
         showSelectPetPanelWithStore(fp, afterSelectPet, panel, titleView, afterCancelSelect);
      }
   }
}
