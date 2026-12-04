package mmo.revival.alliance
{
   import flash.display.InteractiveObject;
   import mmo.interfaces.alliance.occupation.proxy.IAlchemistProxy;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;

   /**
    * REVIVAL. What the later IAllianceOccupationService handed out for the 炼金师公会 at once (its room asks for it as it is
    * made): this loads the 公会's own Alchemist_Proxy (alliance/alchemist/alchemistproxy, of 22 March 2014) the first time it
    * is used and passes each call on to it, as LaterTrainerProxy does for the 训练师公会.
    */
   public class LaterAlchemistProxy implements IAlchemistProxy
   {
      private static const URL:String = "alliance/alchemist/alchemistproxy";
      private static const CLS:String = "mmo.alliance.alchemist.Alchemist_Proxy";

      private var real:IAlchemistProxy;
      private var waiting:Array = [];

      private function withProxy(f:Function):void
      {
         if (real != null)
         {
            f(real);
            return;
         }
         waiting.push(f);
         if (waiting.length > 1) return;
         SimpleCustomLoader.loadSingleResource(URL, CLS, LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中，请稍候……", function(p:*):void
         {
            real = p as IAlchemistProxy;
            var list:Array = waiting;
            waiting = [];
            if (real == null) return;
            for each (var g:Function in list) g(real);
         });
      }

      public function init():void {}

      public function showInformationPanel():void { withProxy(function(p:IAlchemistProxy):void { p.showInformationPanel(); }); }

      public function showIntroducePanel():void { withProxy(function(p:IAlchemistProxy):void { p.showIntroducePanel(); }); }

      public function removeFodderTips(param1:InteractiveObject):void { withProxy(function(p:IAlchemistProxy):void { p.removeFodderTips(param1); }); }

      public function addFodderTips(param1:InteractiveObject, param2:int, param3:int, param4:int):void { withProxy(function(p:IAlchemistProxy):void { p.addFodderTips(param1, param2, param3, param4); }); }

      public function showTaskPanel():void { withProxy(function(p:IAlchemistProxy):void { p.showTaskPanel(); }); }

      public function showAddLevelMovie(param1:int):void { withProxy(function(p:IAlchemistProxy):void { p.showAddLevelMovie(param1); }); }

      public function showStudyPanel():void { withProxy(function(p:IAlchemistProxy):void { p.showStudyPanel(); }); }

      public function showFodderIslandPanel():void { withProxy(function(p:IAlchemistProxy):void { p.showFodderIslandPanel(); }); }

      public function showManualPanel():void { withProxy(function(p:IAlchemistProxy):void { p.showManualPanel(); }); }

      public function showSureJoinPanel():void { withProxy(function(p:IAlchemistProxy):void { p.showSureJoinPanel(); }); }

      public function showAlchemistDictionaryPanel():void { withProxy(function(p:IAlchemistProxy):void { p.showAlchemistDictionaryPanel(); }); }

      public function showOrderPanel():void { withProxy(function(p:IAlchemistProxy):void { p.showOrderPanel(); }); }

      public function showNoJoinPanel():void { withProxy(function(p:IAlchemistProxy):void { p.showNoJoinPanel(); }); }

      public function showAlchemyFurnacePanel():void { withProxy(function(p:IAlchemistProxy):void { p.showAlchemyFurnacePanel(); }); }
   }
}
