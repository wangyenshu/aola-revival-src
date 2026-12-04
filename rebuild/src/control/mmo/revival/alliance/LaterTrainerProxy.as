package mmo.revival.alliance
{
   import mmo.interfaces.alliance.occupation.proxy.ITrainerProxy;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;

   /**
    * REVIVAL. What the later IAllianceOccupationService handed out for the 训练师公会 at once (the room asks for it as it is
    * made): this loads the 公会's own Trainer_Proxy (alliance/trainer/trainerproxy, of 26 February 2014) the first time it is
    * used and passes each call on to it.
    */
   public class LaterTrainerProxy implements ITrainerProxy
   {
      private static const URL:String = "alliance/trainer/trainerproxy";
      private static const CLS:String = "mmo.alliance.trainer.Trainer_Proxy";

      private var real:ITrainerProxy;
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
            real = p as ITrainerProxy;
            var list:Array = waiting;
            waiting = [];
            if (real == null) return;
            for each (var g:Function in list) g(real);
         });
      }

      public function init():void {}

      public function showInformationPanel():void { withProxy(function(p:ITrainerProxy):void { p.showInformationPanel(); }); }

      public function showIntroducePanel():void { withProxy(function(p:ITrainerProxy):void { p.showIntroducePanel(); }); }

      public function showTaskPanel():void { withProxy(function(p:ITrainerProxy):void { p.showTaskPanel(); }); }

      public function showTrainerBasePanel():void { withProxy(function(p:ITrainerProxy):void { p.showTrainerBasePanel(); }); }

      public function showStudyPanel():void { withProxy(function(p:ITrainerProxy):void { p.showStudyPanel(); }); }

      public function showManualPanel():void { withProxy(function(p:ITrainerProxy):void { p.showManualPanel(); }); }

      public function showEdenPanel(param1:int = -1):void { withProxy(function(p:ITrainerProxy):void { p.showEdenPanel(param1); }); }

      public function showSureJoinPanel():void { withProxy(function(p:ITrainerProxy):void { p.showSureJoinPanel(); }); }

      public function showBonus(param1:Array, param2:Function = null):void { withProxy(function(p:ITrainerProxy):void { p.showBonus(param1, param2); }); }

      public function showAddLevelMovie(param1:int):void { withProxy(function(p:ITrainerProxy):void { p.showAddLevelMovie(param1); }); }

      public function showOrderPanel():void { withProxy(function(p:ITrainerProxy):void { p.showOrderPanel(); }); }

      public function showNoJoinPanel():void { withProxy(function(p:ITrainerProxy):void { p.showNoJoinPanel(); }); }
   }
}
