package mmo.play.petfight
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.events.MouseEvent;
   import mmo.common.AlignType;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.loader.common.datastructures.ResourceObject;

   /**
    * REVIVAL. The later engine's PetFight_HelpPanel (lost): a 挑战秘籍 panel of a resource SWF
    * (白皇挑战's wkc_helppanelres HelpPanel0–3), shown in the middle until its close button.
    * RECONSTRUCTED from its use: new PetFight_HelpPanel(resource).showPanel().
    */
   public class PetFight_HelpPanel
   {
      private var _res:ResourceObject;

      public function PetFight_HelpPanel(res:ResourceObject)
      {
         super();
         _res = res;
      }

      public function showPanel():void
      {
         if (_res == null) return;
         SimpleCustomLoader.loadSingleResource(_res.resPath, _res.clsName, LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中，请稍候", function(panel:DisplayObject):void
         {
            if (panel == null) return;
            if (panel is DisplayObjectContainer)
            {
               DisplayObjectContainer(panel).addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
               {
                  var n:String = e.target != null && e.target.hasOwnProperty("name") ? String(e.target.name).toLowerCase() : "";
                  if (n == "btnclose" || n == "btnok" || n == "btnsure") ModalDialogManager.getInstance().removeModalDialog(panel);
               });
            }
            ModalDialogManager.getInstance().addModalDialogWithChangLayer(panel, AlignType.MIDDLE_CENTER);
         });
      }
   }
}
