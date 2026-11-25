package mmo.loader.common.datastructures
{
   /**
    * REVIVAL (aola-revival). The later loader's ResourceObject (the 2013 loader has none): a
    * resource path (without .swf, as ResScheduler takes it) and the class to make from it. In
    * play.swf for the later files that name it: 酷跑星世界's ParkourResConfig, the later areas'
    * rooms (天启七星's panels) and 数码星诺's panel.
    */
   public class ResourceObject
   {
      private var _resPath:String;
      private var _clsName:String;
      private var _pars:Array;

      public function ResourceObject(resPath:String = null, clsName:String = null, pars:Array = null)
      {
         super();
         _resPath = resPath;
         _clsName = clsName;
         _pars = pars;
      }

      public function get resPath():String
      {
         return _resPath;
      }

      public function get clsName():String
      {
         return _clsName;
      }

      public function get pars():Array
      {
         return _pars;
      }
   }
}
