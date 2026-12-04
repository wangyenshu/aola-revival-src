package mmo.interfaces.share
{
   /** REVIVAL. The later ActShareData: what an activity's 分享 shows (LaterShare). */
   public dynamic class LaterShareData
   {
      public var title:*;
      public var pic:*;
      public var msg:*;
      public var panelMsg:*;
      public var actName:String;
      public var mcReward:*;
      public var onShareSuc:Function;

      public function LaterShareData(title:* = null, pic:* = null, msg:* = null)
      {
         this.title = title;
         this.pic = pic;
         this.msg = msg;
      }
   }
}
